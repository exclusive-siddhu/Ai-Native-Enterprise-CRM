from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import select
from app.repositories.base import BaseRepository
from app.models.approval import Approval, ApprovalStatus


class ApprovalRepository(BaseRepository[Approval]):
    def __init__(self):
        super().__init__(Approval)

    def get_pending(self, db: Session, limit: int = 50) -> List[Approval]:
        stmt = select(Approval).where(Approval.status == ApprovalStatus.PENDING).order_by(Approval.created_at.desc()).limit(limit)
        return list(db.execute(stmt).scalars().all())

    def get_by_status(self, db: Session, status: ApprovalStatus, limit: int = 100) -> List[Approval]:
        stmt = select(Approval).where(Approval.status == status).order_by(Approval.created_at.desc()).limit(limit)
        return list(db.execute(stmt).scalars().all())

    def get_for_update(self, db: Session, approval_id: str) -> Optional[Approval]:
        """Fetch approval record with a row-level lock (FOR UPDATE) on PostgreSQL."""
        stmt = select(Approval).where(Approval.id == approval_id)
        # Apply row-level lock ONLY on PostgreSQL to avoid blocking on SQLite during tests
        try:
            if db.bind and db.bind.dialect.name == "postgresql":
                stmt = stmt.with_for_update()
        except Exception:
            pass
        return db.execute(stmt).scalar_one_or_none()


approval_repo = ApprovalRepository()
