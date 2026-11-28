from typing import Optional, List, Dict, Any
from datetime import datetime, timezone, date
from sqlalchemy.orm import Session
from app.repositories.approval_repo import approval_repo
from app.models.approval import Approval, ApprovalStatus
from app.models.user import User, UserRole
from app.schemas.approval import (
    ApprovalCreateRequest,
    FollowupPayloadSchema,
    LeadStatusPayloadSchema,
    InteractionPayloadSchema,
    OpportunityOutcomePayloadSchema,
    ReassignOwnerPayloadSchema,
    ConvertLeadPayloadSchema,
    DeleteRecordPayloadSchema,
)
from app.services.followup_service import followup_service
from app.services.lead_service import lead_service
from app.services.interaction_service import interaction_service
from app.services.opportunity_service import opportunity_service
from app.services.customer_service import customer_service
from app.repositories.lead_repo import lead_repo
from app.repositories.customer_repo import customer_repo
from app.repositories.opportunity_repo import opportunity_repo
from app.repositories.followup_repo import followup_repo
from app.repositories.document_repo import document_repo
from app.models.opportunity import OpportunityStage
from app.schemas.followup import FollowupCreate
from app.schemas.lead import LeadUpdate
from app.schemas.customer import CustomerConvertRequest
from app.schemas.interaction import InteractionCreate
from app.models.followup import FollowupCreatedByType
from app.services.activity_service import activity_service
from app.core.logging import logger

class ConflictError(Exception):
    """Raised when an approval has already been decided."""


WHITELISTED_ACTIONS = {
    "create_followup": FollowupPayloadSchema,
    "update_lead_status": LeadStatusPayloadSchema,
    "log_interaction": InteractionPayloadSchema,
    "mark_opportunity_won_lost": OpportunityOutcomePayloadSchema,
    "reassign_owner": ReassignOwnerPayloadSchema,
    "convert_lead_to_customer": ConvertLeadPayloadSchema,
    "delete_record": DeleteRecordPayloadSchema,
}


class ApprovalService:
    @staticmethod
    def propose_action(
        db: Session,
        request: ApprovalCreateRequest,
        current_user: Optional[User] = None,
    ) -> Approval:
        """Create a pending approval record from an AI Agent recommendation."""
        # 1. Whitelist validation
        if request.action_type not in WHITELISTED_ACTIONS:
            raise ValueError(f"Action '{request.action_type}' is not permitted in the approval engine.")

        # 2. Schema validation
        schema_cls = WHITELISTED_ACTIONS[request.action_type]
        validated_payload = schema_cls(**request.payload).model_dump()

        # 3. Create record
        approval = approval_repo.create(
            db,
            {
                "action_type": request.action_type,
                "payload": validated_payload,
                "status": ApprovalStatus.PENDING,
                "requested_by_agent": request.requested_by_agent,
                "requested_by_user_id": current_user.id if current_user else None,
                "requested_via": request.requested_via or ("AI Assistant" if request.requested_by_agent else "Manual"),
            },
        )

        activity_service.log_activity(
            db=db,
            actor_type="agent",
            action="approval_proposed",
            entity_type="approval",
            entity_id=approval.id,
            details={
                "action_type": approval.action_type,
                "requested_by_agent": approval.requested_by_agent,
            },
        )

        # Admins do not require supervisor sign-off for their own requests: auto-approve & execute immediately
        if current_user and current_user.role == UserRole.ADMIN:
            return ApprovalService.approve_and_execute(
                db=db,
                approval_id=approval.id,
                reviewer=current_user,
                review_notes="Auto-approved (Admin request)",
                allow_admin_auto=True,
            )

        return approval

    @staticmethod
    def approve_and_execute(
        db: Session,
        approval_id: str,
        reviewer: User,
        review_notes: Optional[str] = None,
        allow_admin_auto: bool = False,
    ) -> Approval:
        """Review, lock, approve, and execute a proposal atomically."""
        # 1. Permission re-check
        if reviewer.role not in [UserRole.ADMIN, UserRole.MANAGER, UserRole.SALES_MANAGER]:
            raise PermissionError("Only managers and administrators are authorized to approve proposals.")

        # 2. Row lock (FOR UPDATE)
        approval = approval_repo.get_for_update(db, approval_id)
        if not approval:
            raise ValueError(f"Approval record #{approval_id} not found.")

        # 2b. Prevent self-approval for non-auto-approved requests
        if not (allow_admin_auto and reviewer.role == UserRole.ADMIN):
            if approval.requested_by_user_id and reviewer.id == approval.requested_by_user_id:
                activity_service.log_activity(
                    db=db,
                    actor_type="user",
                    actor_id=reviewer.id,
                    action="approval_self_approve_blocked",
                    entity_type="approval",
                    entity_id=approval.id,
                    details={"action_type": approval.action_type},
                )
                raise PermissionError(
                    "You cannot approve a request you made. Another authorized approver must review it."
                )

        # 3. Atomic Pending-only check
        if approval.status != ApprovalStatus.PENDING:
            raise ConflictError(
                f"Approval #{approval_id} has already been decided (status: {approval.status.value})."
            )

        # 4. Atomic conditional transition state
        now_utc = datetime.now(timezone.utc)
        updated_rows = (
            db.query(Approval)
            .filter(Approval.id == approval_id, Approval.status == ApprovalStatus.PENDING)
            .update(
                {
                    "status": ApprovalStatus.APPROVED,
                    "decision": "approved",
                    "reviewed_by": reviewer.id,
                    "reviewed_at": now_utc,
                    "review_notes": review_notes,
                    "decided_by_user_id": reviewer.id,
                    "decided_at": now_utc,
                    "decision_note": review_notes,
                },
                synchronize_session=False,
            )
        )
        if updated_rows == 0:
            db.rollback()
            raise ConflictError(f"Approval #{approval_id} has already been decided.")
        db.refresh(approval)

        # 5. Execute action payload safely through service layer
        try:
            result = None
            if approval.action_type == "create_followup":
                payload = FollowupPayloadSchema(**approval.payload)
                due = datetime.strptime(payload.due_date, "%Y-%m-%d").date()
                created = followup_service.create_followup(
                    db=db,
                    followup_in=FollowupCreate(
                        title=payload.title,
                        due_date=due,
                        lead_id=payload.lead_id,
                        customer_id=payload.customer_id,
                        description=payload.description,
                        assigned_to=payload.assigned_to or approval.requested_by_user_id,
                        created_by_type=FollowupCreatedByType.AGENT,
                    ),
                    current_user=reviewer,
                )
                result = {"followup_id": created.id, "title": created.title, "due_date": str(created.due_date)}

            elif approval.action_type == "update_lead_status":
                payload = LeadStatusPayloadSchema(**approval.payload)
                updated = lead_service.update_lead(
                    db=db,
                    lead_id=payload.lead_id,
                    lead_in=LeadUpdate(status=payload.new_status, notes=payload.notes),
                    current_user=reviewer,
                )
                result = {"lead_id": updated.id, "new_status": updated.status.value}

            elif approval.action_type == "log_interaction":
                payload = InteractionPayloadSchema(**approval.payload)
                created = interaction_service.create_interaction(
                    db=db,
                    inter_in=InteractionCreate(
                        lead_id=payload.lead_id,
                        customer_id=payload.customer_id,
                        raw_notes=payload.raw_notes,
                        type=payload.type,
                    ),
                    current_user=reviewer,
                )
                result = {"interaction_id": created.id}

            elif approval.action_type == "mark_opportunity_won_lost":
                payload = OpportunityOutcomePayloadSchema(**approval.payload)
                stage_enum = OpportunityStage(payload.stage)
                updated = opportunity_service.update_stage(db, payload.opportunity_id, stage_enum, current_user=reviewer)
                if not updated:
                    raise ValueError(f"Opportunity #{payload.opportunity_id} not found.")
                result = {"opportunity_id": updated.id, "stage": updated.stage.value, "outcome": updated.outcome.value}

            elif approval.action_type == "reassign_owner":
                payload = ReassignOwnerPayloadSchema(**approval.payload)
                et = payload.entity_type
                if et == "lead":
                    obj = lead_repo.get(db, payload.entity_id)
                    if not obj:
                        raise ValueError("Lead not found.")
                    lead_repo.update(db, obj, {"owner_id": payload.new_owner_id})
                elif et == "customer":
                    obj = customer_repo.get(db, payload.entity_id)
                    if not obj:
                        raise ValueError("Customer not found.")
                    customer_repo.update(db, obj, {"owner_id": payload.new_owner_id})
                elif et == "opportunity":
                    obj = opportunity_repo.get(db, payload.entity_id)
                    if not obj:
                        raise ValueError("Opportunity not found.")
                    opportunity_repo.update(db, obj, {"owner_id": payload.new_owner_id})
                elif et == "followup":
                    obj = followup_repo.get(db, payload.entity_id)
                    if not obj:
                        raise ValueError("Follow-up not found.")
                    followup_repo.update(db, obj, {"assigned_to": payload.new_owner_id})
                else:
                    raise ValueError(f"Unsupported entity_type '{et}'.")
                result = {"entity_type": et, "entity_id": payload.entity_id, "new_owner_id": payload.new_owner_id}

            elif approval.action_type == "convert_lead_to_customer":
                payload = ConvertLeadPayloadSchema(**approval.payload)
                conv = customer_service.convert_lead_to_customer(
                    db,
                    CustomerConvertRequest(
                        lead_id=payload.lead_id,
                        create_opportunity=payload.create_opportunity,
                        opportunity_title=payload.opportunity_title,
                        opportunity_value=payload.opportunity_value,
                    ),
                    current_user=reviewer,
                )
                result = {"customer_id": conv["customer"].id, "customer_name": conv["customer"].name}

            elif approval.action_type == "delete_record":
                payload = DeleteRecordPayloadSchema(**approval.payload)
                repo_map = {
                    "lead": lead_repo,
                    "customer": customer_repo,
                    "opportunity": opportunity_repo,
                    "followup": followup_repo,
                    "document": document_repo,
                }
                repo = repo_map.get(payload.entity_type)
                if not repo:
                    raise ValueError(f"Unsupported entity_type '{payload.entity_type}'.")
                deleted = repo.remove(db, payload.entity_id)
                if not deleted:
                    raise ValueError(f"{payload.entity_type} #{payload.entity_id} not found.")
                result = {"deleted": True, "entity_type": payload.entity_type, "entity_id": payload.entity_id}

            approval.status = ApprovalStatus.EXECUTED
            approval.executed_at = datetime.now(timezone.utc)
            approval.execution_result = result
            db.commit()
            db.refresh(approval)

            activity_service.log_activity(
                db=db,
                actor_type="user",
                actor_id=reviewer.id,
                action="approval_executed",
                entity_type="approval",
                entity_id=approval.id,
                details={"action_type": approval.action_type, "result": result},
            )
            return approval

        except Exception as exc:
            approval.status = ApprovalStatus.FAILED
            approval.error_message = str(exc)
            db.commit()
            db.refresh(approval)
            logger.error("Failed to execute approval %s: %s", approval_id, exc)
            raise

    @staticmethod
    def reject_proposal(
        db: Session,
        approval_id: str,
        reviewer: User,
        review_notes: Optional[str] = None,
    ) -> Approval:
        """Reject (or withdraw, if requester) a proposed action."""
        if reviewer.role not in [UserRole.ADMIN, UserRole.MANAGER, UserRole.SALES_MANAGER]:
            raise PermissionError("Only managers and administrators are authorized to reject proposals.")

        approval = approval_repo.get_for_update(db, approval_id)
        if not approval:
            raise ValueError(f"Approval record #{approval_id} not found.")

        if approval.status != ApprovalStatus.PENDING:
            raise ConflictError(f"Approval #{approval_id} has already been decided (status: {approval.status.value}).")

        now_utc = datetime.now(timezone.utc)
        approval.status = ApprovalStatus.REJECTED
        approval.decision = "rejected"
        approval.reviewed_by = reviewer.id
        approval.reviewed_at = now_utc
        approval.review_notes = review_notes
        approval.decided_by_user_id = reviewer.id
        approval.decided_at = now_utc
        approval.decision_note = review_notes
        db.commit()
        db.refresh(approval)

        is_withdrawal = bool(approval.requested_by_user_id and reviewer.id == approval.requested_by_user_id)
        activity_service.log_activity(
            db=db,
            actor_type="user",
            actor_id=reviewer.id,
            action="approval_withdrawn" if is_withdrawal else "approval_rejected",
            entity_type="approval",
            entity_id=approval.id,
            details={"review_notes": review_notes, "withdrawn_by_requester": is_withdrawal},
        )
        return approval

    @staticmethod
    def build_summary(db: Session, approval: Approval) -> str:
        """Build a plain-English summary for an approval item without markdown."""
        p = approval.payload or {}
        at = approval.action_type
        if at == "create_followup":
            title = p.get("title") or "Follow-up task"
            due = p.get("due_date")
            target = ""
            if p.get("lead_id"):
                lead = lead_repo.get(db, p["lead_id"])
                if lead:
                    target = f" with {lead.first_name} {lead.last_name}"
            elif p.get("customer_id"):
                cust = customer_repo.get(db, p["customer_id"])
                if cust:
                    target = f" with {cust.name}"
            return f"{title}{target}, due {due}" if due else f"{title}{target}"
        if at == "update_lead_status":
            lead = lead_repo.get(db, p.get("lead_id", ""))
            who = f"{lead.first_name} {lead.last_name}" if lead else p.get("lead_id", "lead")
            return f"Update lead status for {who} to {p.get('new_status', '')}"
        if at == "log_interaction":
            return f"Log {p.get('type', 'call')} interaction"
        if at == "mark_opportunity_won_lost":
            stage = "Closed Won" if str(p.get("stage", "")).lower() == "closed_won" else "Closed Lost"
            title = p.get("title") or p.get("opportunity_id", "deal")
            return f"Mark deal {title} as {stage}"
        if at == "reassign_owner":
            return f"Reassign {p.get('entity_type', 'record')} owner"
        if at == "convert_lead_to_customer":
            lead = lead_repo.get(db, p.get("lead_id", ""))
            who = f"{lead.first_name} {lead.last_name}" if lead else p.get("lead_id", "lead")
            return f"Convert lead {who} to customer"
        if at == "delete_record":
            label = p.get("label") or p.get("entity_id", "record")
            return f"Delete {p.get('entity_type', 'record')}: {label}"
        return at.replace("_", " ").title()

    @classmethod
    def serialize(cls, db: Session, approval: Approval) -> Dict[str, Any]:
        """Serialize an Approval with requester/decider names, roles, and plain-English summary."""
        requester = approval.requester
        decider_id = approval.decided_by_user_id or approval.reviewed_by
        decider = approval.decider or approval.reviewer
        if not decider and decider_id:
            decider = db.query(User).filter(User.id == decider_id).first()
        if not requester and approval.requested_by_user_id:
            requester = db.query(User).filter(User.id == approval.requested_by_user_id).first()

        req_name = requester.full_name if requester else "Unknown (before tracking)"
        req_role = requester.role.value.replace("_", " ").title() if requester else None
        dec_name = decider.full_name if decider else None
        dec_role = decider.role.value.replace("_", " ").title() if decider else None
        dec_at = approval.decided_at or approval.reviewed_at
        dec_note = approval.decision_note if approval.decision_note is not None else approval.review_notes

        return {
            "id": approval.id,
            "action_type": approval.action_type,
            "payload": approval.payload,
            "status": approval.status,
            "requested_by_agent": approval.requested_by_agent,
            "requested_by_user_id": approval.requested_by_user_id,
            "requested_via": approval.requested_via or ("AI Assistant" if approval.requested_by_agent else "Manual"),
            "requested_by_name": req_name,
            "requested_by_role": req_role,
            "reviewed_by": approval.reviewed_by,
            "reviewed_at": approval.reviewed_at,
            "review_notes": approval.review_notes,
            "decided_by_user_id": decider_id,
            "decided_by_name": dec_name,
            "decided_by_role": dec_role,
            "decided_at": dec_at,
            "decision": approval.decision,
            "decision_note": dec_note,
            "executed_at": approval.executed_at,
            "summary": cls.build_summary(db, approval),
            "execution_result": approval.execution_result,
            "error_message": approval.error_message,
            "created_at": approval.created_at,
            "updated_at": approval.updated_at,
        }


approval_service = ApprovalService()
