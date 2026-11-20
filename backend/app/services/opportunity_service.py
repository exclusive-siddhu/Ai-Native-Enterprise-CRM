from typing import Optional, List, Dict, Any
from sqlalchemy.orm import Session
from app.repositories.opportunity_repo import opportunity_repo
from app.models.opportunity import Opportunity, OpportunityStage, OpportunityOutcome
from app.models.user import User, UserRole
from app.schemas.opportunity import OpportunityCreate, OpportunityUpdate
from app.services.activity_service import activity_service


class OpportunityService:
    @staticmethod
    def list_opportunities(
        db: Session,
        current_user: User,
        stage: Optional[OpportunityStage] = None,
        customer_id: Optional[str] = None,
        skip: int = 0,
        limit: int = 100,
    ) -> List[Opportunity]:
        if customer_id:
            return opportunity_repo.get_by_customer(db, customer_id)
        if stage:
            return opportunity_repo.get_by_stage(db, stage)
        return opportunity_repo.get_multi(db, skip=skip, limit=limit)

    @staticmethod
    def get_kanban_board(db: Session, current_user: User) -> Dict[str, List[Opportunity]]:
        """Fetch opportunities grouped by pipeline stage for the Kanban UI."""
        stages = [
            OpportunityStage.DISCOVERY,
            OpportunityStage.PROPOSAL,
            OpportunityStage.NEGOTIATION,
            OpportunityStage.CLOSED_WON,
            OpportunityStage.CLOSED_LOST,
        ]
        board = {}
        for s in stages:
            board[s.value] = opportunity_repo.get_by_stage(db, s)
        return board

    @staticmethod
    def create_opportunity(db: Session, opp_in: OpportunityCreate, current_user: Optional[User] = None) -> Opportunity:
        data = opp_in.model_dump()
        if not data.get("owner_id") and current_user:
            data["owner_id"] = current_user.id
        
        # Sync outcome
        if data.get("stage") == OpportunityStage.CLOSED_WON:
            data["outcome"] = OpportunityOutcome.WON
        elif data.get("stage") == OpportunityStage.CLOSED_LOST:
            data["outcome"] = OpportunityOutcome.LOST

        opp = opportunity_repo.create(db, data)
        activity_service.log_activity(
            db=db,
            actor_type="user" if current_user else "system",
            actor_id=current_user.id if current_user else None,
            action="opportunity_created",
            entity_type="opportunity",
            entity_id=opp.id,
            details={"title": opp.title, "stage": opp.stage.value, "value": opp.value},
        )
        return opp

    @staticmethod
    def update_stage(db: Session, opp_id: str, new_stage: OpportunityStage, current_user: Optional[User] = None) -> Optional[Opportunity]:
        opp = opportunity_repo.get(db, opp_id)
        if not opp:
            return None
        opp.stage = new_stage
        if new_stage == OpportunityStage.CLOSED_WON:
            opp.outcome = OpportunityOutcome.WON
        elif new_stage == OpportunityStage.CLOSED_LOST:
            opp.outcome = OpportunityOutcome.LOST
        else:
            opp.outcome = OpportunityOutcome.OPEN
        db.commit()
        db.refresh(opp)
        activity_service.log_activity(
            db=db,
            actor_type="user" if current_user else "system",
            actor_id=current_user.id if current_user else None,
            action="opportunity_stage_changed",
            entity_type="opportunity",
            entity_id=opp.id,
            details={"new_stage": new_stage.value, "outcome": opp.outcome.value},
        )
        return opp


opportunity_service = OpportunityService()
