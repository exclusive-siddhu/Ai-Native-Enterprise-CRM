from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from app.services.lead_service import lead_service
from app.repositories.user_repo import user_repo
from app.models.lead import LeadStatus, LeadPriority
from app.models.user import UserRole


def get_leads(
    db: Session,
    user_id: str,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    limit: int = 10,
) -> List[Dict[str, Any]]:
    """Retrieve leads matching filters, enforcing row-level tenancy for sales reps."""
    user = user_repo.get(db, user_id)
    if not user:
        return []

    status_enum = LeadStatus(status) if status else None
    priority_enum = LeadPriority(priority) if priority else None

    leads = lead_service.list_leads(
        db=db,
        current_user=user,
        status=status_enum,
        priority=priority_enum,
        limit=limit,
    )

    return [
        {
            "id": lead.id,
            "name": f"{lead.first_name} {lead.last_name}",
            "email": lead.email,
            "company": lead.company,
            "industry": lead.industry,
            "source": lead.source,
            "status": lead.status.value,
            "score": lead.score,
            "priority": lead.priority.value,
            "score_source": lead.score_source,
            "score_factors": lead.score_factors,
        }
        for lead in leads
    ]


def get_lead_details(db: Session, user_id: str, lead_id: str) -> Optional[Dict[str, Any]]:
    """Fetch complete details for a specific lead."""
    user = user_repo.get(db, user_id)
    from app.repositories.lead_repo import lead_repo
    lead = lead_repo.get(db, lead_id)
    if not lead:
        return None

    # Tenancy check
    if user and user.role == UserRole.SALES_REP and lead.owner_id and lead.owner_id != user.id:
        return {"error": "Access denied: Lead not assigned to current sales representative"}

    return {
        "id": lead.id,
        "name": f"{lead.first_name} {lead.last_name}",
        "email": lead.email,
        "phone": lead.phone,
        "company": lead.company,
        "industry": lead.industry,
        "status": lead.status.value,
        "score": lead.score,
        "priority": lead.priority.value,
        "score_factors": lead.score_factors,
        "notes": lead.notes,
        "interactions_count": len(lead.interactions) if lead.interactions else 0,
    }
