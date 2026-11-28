from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.deps import get_current_user
from app.services.followup_service import followup_service
from app.repositories.followup_repo import followup_repo
from app.schemas.followup import FollowupCreate, FollowupUpdate, FollowupResponse
from app.schemas.common import MessageResponse
from app.models.followup import FollowupStatus
from app.models.user import User, UserRole

router = APIRouter(prefix="/followups", tags=["Follow-ups"])


@router.get("", response_model=List[FollowupResponse])
def list_followups(
    pending_only: bool = Query(False),
    customer_id: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve follow-up tasks, with optional filter for pending tasks or customer."""
    return followup_service.list_followups(db, current_user, pending_only=pending_only, customer_id=customer_id)


@router.post("", response_model=FollowupResponse, status_code=status.HTTP_201_CREATED)
def create_followup(
    followup_in: FollowupCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Schedule a follow-up task."""
    return followup_service.create_followup(db, followup_in, current_user=current_user)


@router.post("/{id}/complete", response_model=FollowupResponse)
def complete_followup(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark a follow-up task as completed."""
    completed = followup_service.mark_completed(db, id, current_user=current_user)
    if not completed:
        raise HTTPException(status_code=404, detail="Follow-up not found")
    return completed


@router.patch("/{id}", response_model=FollowupResponse)
def update_followup(
    id: str,
    followup_in: FollowupUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update follow-up fields or toggle status between pending and completed."""
    fu = followup_repo.get(db, id)
    if not fu:
        raise HTTPException(status_code=404, detail="Follow-up not found")
    if current_user.role == UserRole.SALES_REP and fu.assigned_to and fu.assigned_to != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only update your own follow-ups.")
    updates = followup_in.model_dump(exclude_unset=True)
    if "status" in updates:
        if updates["status"] == FollowupStatus.COMPLETED:
            fu.completed_at = datetime.now(timezone.utc)
        elif updates["status"] == FollowupStatus.PENDING:
            fu.completed_at = None
    for k, v in updates.items():
        setattr(fu, k, v)
    db.commit()
    db.refresh(fu)
    return fu


@router.delete("/{id}", response_model=MessageResponse)
def delete_followup(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    deleted = followup_repo.remove(db, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Follow-up not found")
    return MessageResponse(message="Follow-up deleted successfully")
