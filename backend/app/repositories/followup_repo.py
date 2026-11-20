from typing import Optional, List
from datetime import date
from sqlalchemy.orm import Session
from sqlalchemy import select, and_
from app.repositories.base import BaseRepository
from app.models.followup import Followup, FollowupStatus


class FollowupRepository(BaseRepository[Followup]):
    def __init__(self):
        super().__init__(Followup)

    def get_pending(self, db: Session, assignee_id: Optional[str] = None) -> List[Followup]:
        stmt = select(Followup).where(Followup.status == FollowupStatus.PENDING)
        if assignee_id:
            stmt = stmt.where(Followup.assigned_to == assignee_id)
        stmt = stmt.order_by(Followup.due_date.asc())
        return list(db.execute(stmt).scalars().all())

    def get_overdue(self, db: Session) -> List[Followup]:
        today = date.today()
        stmt = select(Followup).where(
            and_(
                Followup.status == FollowupStatus.PENDING,
                Followup.due_date < today,
            )
        ).order_by(Followup.due_date.asc())
        return list(db.execute(stmt).scalars().all())

    def get_by_customer(self, db: Session, customer_id: str) -> List[Followup]:
        stmt = select(Followup).where(Followup.customer_id == customer_id).order_by(Followup.due_date.asc())
        return list(db.execute(stmt).scalars().all())


followup_repo = FollowupRepository()
