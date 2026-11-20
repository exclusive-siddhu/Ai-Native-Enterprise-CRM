from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.deps import get_current_user, require_role
from app.repositories.lead_repo import lead_repo
from app.schemas.lead import LeadScoreExplainResponse
from app.schemas.common import MessageResponse
from app.ml.lead_scoring import lead_scoring_model
from app.models.user import User, UserRole

router = APIRouter(prefix="/scoring", tags=["AI Scoring"])


@router.get("/leads/{id}/explain", response_model=LeadScoreExplainResponse)
def explain_lead_score(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Explain contributing factors for a lead's score with origin labeling."""
    lead = lead_repo.get(db, id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    rec = "High priority prospect — engage immediately." if lead.score >= 75 else "Nurture with regular content touches."

    return LeadScoreExplainResponse(
        lead_id=lead.id,
        score=lead.score,
        priority=lead.priority,
        score_source=lead.score_source,
        factors=lead.score_factors or {},
        recommendation=rec,
    )


@router.post("/train", response_model=MessageResponse)
def retrain_scoring_model(
    current_user: User = Depends(require_role([UserRole.ADMIN, UserRole.MANAGER])),
):
    """Trigger background model re-training."""
    from app.ml.train import train_all_models
    train_all_models()
    return MessageResponse(message="Scoring and churn models retrained successfully.")
