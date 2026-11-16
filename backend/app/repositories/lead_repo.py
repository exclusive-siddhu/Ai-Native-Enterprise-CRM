from typing import Optional, List, Dict
from sqlalchemy.orm import Session
from sqlalchemy import select, or_, func
from app.repositories.base import BaseRepository
from app.models.lead import Lead, LeadStatus, LeadPriority


class LeadRepository(BaseRepository[Lead]):
    def __init__(self):
        super().__init__(Lead)

    def search(
        self,
        db: Session,
        query: Optional[str] = None,
        status: Optional[LeadStatus] = None,
        priority: Optional[LeadPriority] = None,
        owner_id: Optional[str] = None,
        skip: int = 0,
        limit: int = 50,
    ) -> List[Lead]:
        stmt = select(Lead)
        if query:
            q = f"%{query}%"
            stmt = stmt.where(
                or_(
                    Lead.first_name.ilike(q),
                    Lead.last_name.ilike(q),
                    Lead.email.ilike(q),
                    Lead.company.ilike(q),
                )
            )
        if status:
            stmt = stmt.where(Lead.status == status)
        if priority:
            stmt = stmt.where(Lead.priority == priority)
        if owner_id:
            stmt = stmt.where(Lead.owner_id == owner_id)
        stmt = stmt.order_by(Lead.score.desc(), Lead.created_at.desc()).offset(skip).limit(limit)
        return list(db.execute(stmt).scalars().all())

    def count_by_status(self, db: Session) -> Dict[str, int]:
        stmt = select(Lead.status, func.count(Lead.id)).group_by(Lead.status)
        results = db.execute(stmt).all()
        return {status.value: count for status, count in results}


lead_repo = LeadRepository()
