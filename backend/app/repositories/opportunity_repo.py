from typing import Optional, List, Dict, Any
from datetime import date
from sqlalchemy.orm import Session
from sqlalchemy import select, func, and_
from app.repositories.base import BaseRepository
from app.models.opportunity import Opportunity, OpportunityStage, OpportunityOutcome


class OpportunityRepository(BaseRepository[Opportunity]):
    def __init__(self):
        super().__init__(Opportunity)

    def get_by_stage(self, db: Session, stage: OpportunityStage) -> List[Opportunity]:
        stmt = select(Opportunity).where(Opportunity.stage == stage).order_by(Opportunity.value.desc())
        return list(db.execute(stmt).scalars().all())

    def get_by_customer(self, db: Session, customer_id: str) -> List[Opportunity]:
        stmt = select(Opportunity).where(Opportunity.customer_id == customer_id).order_by(Opportunity.created_at.desc())
        return list(db.execute(stmt).scalars().all())

    def get_stage_summaries(self, db: Session) -> List[Dict[str, Any]]:
        stmt = select(
            Opportunity.stage,
            func.count(Opportunity.id),
            func.coalesce(func.sum(Opportunity.value), 0.0),
        ).group_by(Opportunity.stage)
        results = db.execute(stmt).all()
        return [
            {"stage": stage.value, "count": count, "total_value": float(total)}
            for stage, count, total in results
        ]

    def get_delayed_opportunities(self, db: Session) -> List[Opportunity]:
        today = date.today()
        stmt = select(Opportunity).where(
            and_(
                Opportunity.outcome == OpportunityOutcome.OPEN,
                Opportunity.expected_close_date < today,
            )
        ).order_by(Opportunity.expected_close_date.asc())
        return list(db.execute(stmt).scalars().all())

    def get_total_pipeline_value(self, db: Session) -> float:
        stmt = select(func.coalesce(func.sum(Opportunity.value), 0.0)).where(
            Opportunity.outcome == OpportunityOutcome.OPEN
        )
        return float(db.execute(stmt).scalar() or 0.0)


opportunity_repo = OpportunityRepository()
