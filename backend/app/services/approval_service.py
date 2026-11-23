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
)
from app.services.followup_service import followup_service
from app.services.lead_service import lead_service
from app.services.interaction_service import interaction_service
from app.schemas.followup import FollowupCreate
from app.schemas.lead import LeadUpdate
from app.schemas.interaction import InteractionCreate
from app.models.followup import FollowupCreatedByType
from app.services.activity_service import activity_service
from app.core.logging import logger

WHITELISTED_ACTIONS = {
    "create_followup": FollowupPayloadSchema,
    "update_lead_status": LeadStatusPayloadSchema,
    "log_interaction": InteractionPayloadSchema,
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
        return approval

    @staticmethod
    def approve_and_execute(
        db: Session,
        approval_id: str,
        reviewer: User,
        review_notes: Optional[str] = None,
    ) -> Approval:
        """Review, lock, approve, and execute a proposal idempotently."""
        # 1. Permission re-check
        if reviewer.role not in [UserRole.ADMIN, UserRole.MANAGER]:
            raise PermissionError("Only managers and administrators are authorized to approve proposals.")

        # 2. Row lock (FOR UPDATE)
        approval = approval_repo.get_for_update(db, approval_id)
        if not approval:
            raise ValueError(f"Approval record #{approval_id} not found.")

        # 2b. Prevent self-approval
        # Admin has superuser override authority.
        # AI-agent proposals (requested_by_agent) are designed for supervisor review & approval.
        # Self-approval is only blocked if a non-admin user manually creates a proposal and attempts to self-approve.
        if approval.requested_by_user_id and reviewer.id == approval.requested_by_user_id:
            if reviewer.role != UserRole.ADMIN and not approval.requested_by_agent:
                raise PermissionError("Self-approval is prohibited: a user cannot approve their own approval request.")

        # 3. Idempotent check
        if approval.status == ApprovalStatus.EXECUTED:
            logger.info("Approval %s is already executed. Returning idempotent record.", approval_id)
            return approval

        if approval.status != ApprovalStatus.PENDING:
            raise ValueError(f"Approval #{approval_id} cannot be executed in state '{approval.status.value}'.")

        # 4. Transition state
        approval.status = ApprovalStatus.APPROVED
        approval.reviewed_by = reviewer.id
        approval.reviewed_at = datetime.now(timezone.utc)
        approval.review_notes = review_notes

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

            approval.status = ApprovalStatus.EXECUTED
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
        """Reject a proposed action."""
        if reviewer.role not in [UserRole.ADMIN, UserRole.MANAGER]:
            raise PermissionError("Only managers and administrators are authorized to reject proposals.")

        approval = approval_repo.get_for_update(db, approval_id)
        if not approval:
            raise ValueError(f"Approval record #{approval_id} not found.")

        if approval.status != ApprovalStatus.PENDING:
            raise ValueError(f"Approval #{approval_id} is not pending.")

        approval.status = ApprovalStatus.REJECTED
        approval.reviewed_by = reviewer.id
        approval.reviewed_at = datetime.now(timezone.utc)
        approval.review_notes = review_notes
        db.commit()
        db.refresh(approval)

        activity_service.log_activity(
            db=db,
            actor_type="user",
            actor_id=reviewer.id,
            action="approval_rejected",
            entity_type="approval",
            entity_id=approval.id,
            details={"review_notes": review_notes},
        )
        return approval


approval_service = ApprovalService()
