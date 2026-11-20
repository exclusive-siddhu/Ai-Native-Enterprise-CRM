from typing import Optional, List
from sqlalchemy.orm import Session
from app.repositories.followup_repo import followup_repo
from app.models.followup import Followup, FollowupStatus, FollowupCreatedByType
from app.models.user import User, UserRole
from app.schemas.followup import FollowupCreate, FollowupUpdate
from app.services.activity_service import activity_service


class FollowupService:
    @staticmethod
    def create_followup(db: Session, followup_in: FollowupCreate, current_user: Optional[User] = None) -> Followup:
        data = followup_in.model_dump()
        if not data.get("assigned_to") and current_user:
            data["assigned_to"] = current_user.id
        followup = followup_repo.create(db, data)
        activity_service.log_activity(
            db=db,
            actor_type="user" if current_user else "system",
            actor_id=current_user.id if current_user else None,
            action="followup_created",
            entity_type="followup",
            entity_id=followup.id,
            details={"title": followup.title, "due_date": str(followup.due_date), "created_by_type": followup.created_by_type.value},
        )
        return followup

    @staticmethod
    def list_followups(db: Session, current_user: User, pending_only: bool = False, customer_id: Optional[str] = None) -> List[Followup]:
        if customer_id:
            return followup_repo.get_by_customer(db, customer_id)
        assignee_id = current_user.id if current_user.role == UserRole.SALES_REP else None
        if pending_only:
            return followup_repo.get_pending(db, assignee_id=assignee_id)
        return followup_repo.get_multi(db)

    @staticmethod
    def mark_completed(db: Session, followup_id: str, current_user: Optional[User] = None) -> Optional[Followup]:
        followup = followup_repo.get(db, followup_id)
        if not followup:
            return None
        followup.status = FollowupStatus.COMPLETED
        db.commit()
        db.refresh(followup)
        activity_service.log_activity(
            db=db,
            actor_type="user" if current_user else "system",
            actor_id=current_user.id if current_user else None,
            action="followup_completed",
            entity_type="followup",
            entity_id=followup.id,
        )
        return followup


followup_service = FollowupService()
