from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.deps import get_current_user, require_role
from app.services.lead_service import lead_service
from app.repositories.lead_repo import lead_repo
from app.models.lead import LeadStatus, LeadPriority
from app.models.user import User, UserRole
from app.schemas.lead import LeadCreate, LeadUpdate, LeadResponse
from app.schemas.common import MessageResponse

router = APIRouter(prefix="/leads", tags=["Leads"])


@router.get("", response_model=List[LeadResponse])
def list_leads(
    query: Optional[str] = Query(None, description="Search by name, email, or company"),
    status: Optional[LeadStatus] = Query(None),
    priority: Optional[LeadPriority] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve leads with search and filters, enforcing tenancy for sales reps."""
    return lead_service.list_leads(
        db=db,
        current_user=current_user,
        query=query,
        status=status,
        priority=priority,
        skip=skip,
        limit=limit,
    )


@router.post("", response_model=LeadResponse, status_code=status.HTTP_201_CREATED)
def create_lead(
    lead_in: LeadCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new lead and automatically compute initial score."""
    return lead_service.create_lead(db, lead_in, current_user=current_user)


@router.get("/{id}", response_model=LeadResponse)
def get_lead(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get single lead profile."""
    lead = lead_repo.get(db, id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    if current_user.role == UserRole.SALES_REP and lead.owner_id and lead.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied: lead assigned to another representative")
    return lead


@router.patch("/{id}", response_model=LeadResponse)
def update_lead(
    id: str,
    lead_in: LeadUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update lead information."""
    lead = lead_service.update_lead(db, id, lead_in, current_user=current_user)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


@router.post("/{id}/recompute-score", response_model=LeadResponse)
@router.post("/{id}/score", response_model=LeadResponse)
def recompute_lead_score(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Trigger scoring re-evaluation based on latest engagement data."""
    lead = lead_service.recompute_score(db, id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


@router.delete("/{id}", response_model=MessageResponse)
def delete_lead(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.ADMIN, UserRole.MANAGER])),
):
    """Delete a lead (manager and admin only; sales reps cannot delete)."""
    deleted = lead_repo.remove(db, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Lead not found")
    return MessageResponse(message="Lead successfully deleted")
