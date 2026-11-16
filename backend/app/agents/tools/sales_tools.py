from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from app.repositories.opportunity_repo import opportunity_repo
from app.models.opportunity import OpportunityStage


def get_opportunities(db: Session, stage: Optional[str] = None) -> List[Dict[str, Any]]:
    """Retrieve sales pipeline opportunities."""
    stage_enum = OpportunityStage(stage) if stage else None
    opps = opportunity_repo.get_by_stage(db, stage_enum) if stage_enum else opportunity_repo.get_multi(db)
    return [
        {
            "id": o.id,
            "title": o.title,
            "stage": o.stage.value,
            "value": o.value,
            "expected_close_date": str(o.expected_close_date),
            "outcome": o.outcome.value,
        }
        for o in opps
    ]


def get_delayed_deals(db: Session) -> List[Dict[str, Any]]:
    """Flag open opportunities past their expected close date."""
    delayed = opportunity_repo.get_delayed_opportunities(db)
    return [
        {
            "id": o.id,
            "title": o.title,
            "stage": o.stage.value,
            "value": o.value,
            "expected_close_date": str(o.expected_close_date),
        }
        for o in delayed
    ]


def draft_followup_plan(lead_ids: List[str], agenda: str) -> Dict[str, Any]:
    """Structure proposed follow-up activities for high-priority targets."""
    return {
        "target_lead_count": len(lead_ids),
        "lead_ids": lead_ids,
        "recommended_title": f"Follow-up: {agenda}",
        "recommended_due_days": 3,
        "suggested_agenda": agenda,
    }
