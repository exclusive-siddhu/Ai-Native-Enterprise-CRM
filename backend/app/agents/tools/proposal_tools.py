from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from app.services.approval_service import approval_service
from app.schemas.approval import ApprovalCreateRequest
from app.core.logging import logger


def propose_followup(
    db: Session,
    user_id: str,
    title: str,
    due_date: str,
    lead_id: Optional[str] = None,
    customer_id: Optional[str] = None,
    description: Optional[str] = None,
    agent_name: str = "crm_coordinator",
) -> Dict[str, Any]:
    """
    Controlled tool: Creates a PENDING approval row proposing a new follow-up task.
    Never modifies the followups table directly.
    """
    logger.info("Agent '%s' proposing follow-up for user '%s': %s", agent_name, user_id, title)
    payload = {
        "title": title,
        "due_date": due_date,
        "lead_id": lead_id,
        "customer_id": customer_id,
        "description": description,
        "assigned_to": user_id,
    }
    
    # We pass user_id via mock User object or query
    from app.repositories.user_repo import user_repo
    user = user_repo.get(db, user_id)

    approval = approval_service.propose_action(
        db=db,
        request=ApprovalCreateRequest(
            action_type="create_followup",
            payload=payload,
            requested_by_agent=agent_name,
            requested_via="AI Assistant",
        ),
        current_user=user,
    )

    return {
        "status": "proposal_submitted",
        "approval_id": approval.id,
        "action_type": approval.action_type,
        "message": f"Proposal #{approval.id} created with status PENDING. Awaiting manager approval.",
    }


def propose_lead_status(
    db: Session,
    user_id: str,
    lead_id: str,
    new_status: str,
    notes: Optional[str] = None,
    agent_name: str = "crm_coordinator",
) -> Dict[str, Any]:
    """Controlled tool: Proposes a lead status change for human approval."""
    payload = {
        "lead_id": lead_id,
        "new_status": new_status,
        "notes": notes,
    }
    from app.repositories.user_repo import user_repo
    user = user_repo.get(db, user_id)

    approval = approval_service.propose_action(
        db=db,
        request=ApprovalCreateRequest(
            action_type="update_lead_status",
            payload=payload,
            requested_by_agent=agent_name,
        ),
        current_user=user,
    )

    return {
        "status": "proposal_submitted",
        "approval_id": approval.id,
        "action_type": approval.action_type,
        "message": f"Proposal #{approval.id} to update lead #{lead_id} status to '{new_status}' is PENDING manager review.",
    }
