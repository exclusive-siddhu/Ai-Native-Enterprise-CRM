from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.deps import get_current_user
from app.core.rate_limit import rate_limit_ai
from app.services.interaction_service import interaction_service
from app.repositories.interaction_repo import interaction_repo
from app.schemas.interaction import InteractionCreate, InteractionResponse, SummarizeResponse
from app.ai.summarizer import summarize_interaction_notes
from app.models.user import User

router = APIRouter(prefix="/interactions", tags=["Interactions"])


@router.get("", response_model=List[InteractionResponse])
def list_interactions(
    lead_id: Optional[str] = Query(None),
    customer_id: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve logged interactions."""
    if customer_id:
        return interaction_service.get_timeline_for_customer(db, customer_id)
    if lead_id:
        return interaction_service.get_timeline_for_lead(db, lead_id)
    return interaction_repo.get_multi(db, limit=limit)


@router.post("", response_model=InteractionResponse, status_code=status.HTTP_201_CREATED)
def create_interaction(
    inter_in: InteractionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Log a call, meeting, email, or internal note."""
    return interaction_service.create_interaction(db, inter_in, current_user=current_user)


@router.post("/{id}/summarize", response_model=SummarizeResponse)
def summarize_interaction(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(rate_limit_ai),
):
    """
    Module 5: Generate AI summary, extract key action items, and suggest follow-ups.
    Tags result with source_type: 'llm'.
    """
    interaction = interaction_repo.get(db, id)
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction record not found")

    result = summarize_interaction_notes(interaction.raw_notes)

    # Persist summary onto interaction record
    interaction.ai_summary = result["summary"]
    interaction.action_items = result["action_items"]
    interaction.summary_source = "llm"
    db.commit()
    db.refresh(interaction)

    return SummarizeResponse(
        interaction_id=interaction.id,
        ai_summary=result["summary"],
        action_items=result["action_items"],
        suggested_followups=result.get("suggested_followups", []),
        source_type="llm",
    )
