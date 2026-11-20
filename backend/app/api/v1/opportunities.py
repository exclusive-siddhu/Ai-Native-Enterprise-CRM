from typing import List, Dict, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.deps import get_current_user, require_role
from app.services.opportunity_service import opportunity_service
from app.repositories.opportunity_repo import opportunity_repo
from app.models.opportunity import OpportunityStage
from app.models.user import User, UserRole
from app.schemas.opportunity import OpportunityCreate, OpportunityUpdate, OpportunityResponse
from app.schemas.common import MessageResponse

router = APIRouter(prefix="/opportunities", tags=["Sales Opportunities"])


@router.get("", response_model=List[OpportunityResponse])
def list_opportunities(
    stage: Optional[OpportunityStage] = Query(None),
    customer_id: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List opportunities, optionally filtered by stage or customer."""
    return opportunity_service.list_opportunities(db, current_user, stage=stage, customer_id=customer_id, skip=skip, limit=limit)


@router.get("/kanban", response_model=Dict[str, List[OpportunityResponse]])
def get_kanban_board(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve deals grouped by stage for Kanban drag-and-drop board."""
    return opportunity_service.get_kanban_board(db, current_user)


@router.post("", response_model=OpportunityResponse, status_code=status.HTTP_201_CREATED)
def create_opportunity(
    opp_in: OpportunityCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new sales opportunity deal."""
    return opportunity_service.create_opportunity(db, opp_in, current_user=current_user)


@router.patch("/{id}/stage", response_model=OpportunityResponse)
def update_opportunity_stage(
    id: str,
    new_stage: OpportunityStage,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Drag card to a new stage on the Kanban board."""
    updated = opportunity_service.update_stage(db, id, new_stage, current_user=current_user)
    if not updated:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    return updated


@router.patch("/{id}", response_model=OpportunityResponse)
def update_opportunity(
    id: str,
    opp_in: OpportunityUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    opp = opportunity_repo.get(db, id)
    if not opp:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    return opportunity_repo.update(db, opp, opp_in.model_dump(exclude_unset=True))


@router.delete("/{id}", response_model=MessageResponse)
def delete_opportunity(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.ADMIN, UserRole.MANAGER])),
):
    deleted = opportunity_repo.remove(db, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    return MessageResponse(message="Opportunity deleted successfully")
