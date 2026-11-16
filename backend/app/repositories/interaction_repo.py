from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import select
from app.repositories.base import BaseRepository
from app.models.interaction import Interaction


class InteractionRepository(BaseRepository[Interaction]):
    def __init__(self):
        super().__init__(Interaction)

    def get_by_customer(self, db: Session, customer_id: str, limit: int = 50) -> List[Interaction]:
        stmt = select(Interaction).where(Interaction.customer_id == customer_id).order_by(Interaction.occurred_at.desc()).limit(limit)
        return list(db.execute(stmt).scalars().all())

    def get_by_lead(self, db: Session, lead_id: str, limit: int = 50) -> List[Interaction]:
        stmt = select(Interaction).where(Interaction.lead_id == lead_id).order_by(Interaction.occurred_at.desc()).limit(limit)
        return list(db.execute(stmt).scalars().all())


interaction_repo = InteractionRepository()
