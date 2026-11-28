from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ValidationError
from sqlalchemy.orm import Session

from app.agents.action_registry import ACTION_REGISTRY
from app.agents.draft_store import draft_store
from app.core.deps import get_current_user
from app.core.rate_limit import rate_limit_actions
from app.db.session import get_db
from app.models.user import User
from app.services.activity_service import activity_service

router = APIRouter(prefix="/assistant/actions", tags=["assistant-actions"])


class ConfirmActionRequest(BaseModel):
    payload: Optional[Dict[str, Any]] = None


@router.post("/{draft_id}/confirm")
def confirm_action_draft(
    draft_id: str,
    body: Optional[ConfirmActionRequest] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(rate_limit_actions),
) -> Dict[str, Any]:
    """Confirm and execute a user-owned assistant action draft (or queue Tier 2 for approval)."""
    draft = draft_store.get(draft_id)
    if not draft:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Action draft not found.")

    if draft.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You cannot confirm another user's draft.")

    if draft.status == "EXPIRED":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This action draft has expired. Please ask the assistant to prepare it again.",
        )
    if draft.status == "CANCELLED":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This action draft was cancelled and cannot be confirmed.",
        )
    if draft.status == "CONFIRMED":
        cached = dict(draft.result or {})
        return {
            "draft_id": draft.id,
            "action": draft.action,
            "tier": draft.tier,
            "status": cached.get("status", "confirmed"),
            "idempotent": True,
            **cached,
        }

    spec = ACTION_REGISTRY.get(draft.action)
    if not spec:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Unknown action '{draft.action}'.")

    if current_user.role not in spec.allowed_roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Your role ({current_user.role.value}) is not permitted to perform {draft.action}.",
        )

    merged_payload = dict(draft.payload)
    if body and body.payload:
        merged_payload.update(body.payload)

    try:
        validated = spec.input_schema.model_validate(merged_payload)
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid action payload: {exc.errors()}",
        )

    try:
        result = spec.executor(db, current_user, validated.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    draft_store.mark_confirmed(draft.id, result)
    activity_service.log_activity(
        db=db,
        actor_type="user",
        actor_id=current_user.id,
        action=f"assistant_action_confirmed:{draft.action}",
        entity_type="assistant_draft",
        entity_id=draft.id,
        details={"tier": draft.tier, "result": result},
    )

    return {
        "draft_id": draft.id,
        "action": draft.action,
        "tier": draft.tier,
        "status": result.get("status", "confirmed"),
        "idempotent": False,
        **result,
    }


@router.post("/{draft_id}/cancel")
def cancel_action_draft(
    draft_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(rate_limit_actions),
) -> Dict[str, Any]:
    """Cancel a pending assistant action draft."""
    draft = draft_store.get(draft_id)
    if not draft:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Action draft not found.")

    if draft.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You cannot cancel another user's draft.")

    if draft.status == "CONFIRMED":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This action has already been confirmed and cannot be cancelled.",
        )

    draft_store.mark_cancelled(draft.id)
    activity_service.log_activity(
        db=db,
        actor_type="user",
        actor_id=current_user.id,
        action=f"assistant_action_cancelled:{draft.action}",
        entity_type="assistant_draft",
        entity_id=draft.id,
    )

    return {
        "draft_id": draft.id,
        "action": draft.action,
        "status": "cancelled",
        "message": "Action draft cancelled.",
    }
