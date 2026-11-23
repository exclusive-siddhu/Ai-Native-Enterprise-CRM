from typing import Optional, List
from sqlalchemy.orm import Session
from app.repositories.interaction_repo import interaction_repo
from app.models.interaction import Interaction
from app.models.user import User
from app.schemas.interaction import InteractionCreate
from app.services.activity_service import activity_service


class InteractionService:
    @staticmethod
    def create_interaction(db: Session, inter_in: InteractionCreate, current_user: Optional[User] = None) -> Interaction:
        data = inter_in.model_dump()
        if current_user:
            data["created_by"] = current_user.id

        # Clean non-model fields
        for extra in ["channel", "content", "subject", "direction"]:
            data.pop(extra, None)

        interaction = interaction_repo.create(db, data)
        activity_service.log_activity(
            db=db,
            actor_type="user" if current_user else "system",
            actor_id=current_user.id if current_user else None,
            action="interaction_logged",
            entity_type="interaction",
            entity_id=interaction.id,
            details={"type": interaction.type.value, "lead_id": interaction.lead_id, "customer_id": interaction.customer_id},
        )
        return interaction

    @staticmethod
    def get_timeline_for_customer(db: Session, customer_id: str) -> List[Interaction]:
        return interaction_repo.get_by_customer(db, customer_id)

    @staticmethod
    def get_timeline_for_lead(db: Session, lead_id: str) -> List[Interaction]:
        return interaction_repo.get_by_lead(db, lead_id)


interaction_service = InteractionService()
