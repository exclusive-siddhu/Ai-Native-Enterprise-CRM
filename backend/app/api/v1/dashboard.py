from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import select, func, desc
from app.db.session import get_db
from app.core.deps import get_current_user
from app.services.dashboard_service import dashboard_service
from app.schemas.analytics import DashboardKPIs
from app.models.user import User
from app.models.activity_log import ActivityLog
from app.repositories.lead_repo import lead_repo
from app.repositories.customer_repo import customer_repo
from app.repositories.opportunity_repo import opportunity_repo
from app.repositories.approval_repo import approval_repo
from app.models.lead import LeadStatus

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=DashboardKPIs)
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve aggregate CRM and AI activity KPIs."""
    return dashboard_service.get_summary(db)


@router.get("/metrics")
def get_dashboard_metrics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve executive Bento Dashboard KPIs."""
    total_leads = lead_repo.count(db)
    counts = lead_repo.count_by_status(db)
    qualified = counts.get(LeadStatus.QUALIFIED.value, 0)
    customers = customer_repo.get_multi(db)
    total_mrr = sum(getattr(c, "mrr", 0.0) or 0.0 for c in customers)
    churn_count = sum(1 for c in customers if (getattr(c, "churn_risk", 0.0) or 0.0) >= 0.5)
    pipeline_val = opportunity_repo.get_total_pipeline_value(db)
    pending_appr = len(approval_repo.get_pending(db))

    return {
        "total_leads": total_leads,
        "qualified_leads": qualified,
        "active_customers": len(customers),
        "total_mrr": total_mrr,
        "total_pipeline_value": pipeline_val,
        "pending_approvals_count": pending_appr,
        "churn_risk_count": churn_count,
        "source_type": "statistical",
    }


@router.get("/activities")
def get_dashboard_activities(
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve real-time audit log stream."""
    stmt = select(ActivityLog).order_by(desc(ActivityLog.created_at)).limit(limit)
    logs = list(db.execute(stmt).scalars().all())
    return [
        {
            "id": log.id,
            "action": log.action,
            "actor_type": log.actor_type,
            "details": log.details,
            "created_at": log.created_at.isoformat(),
        }
        for log in logs
    ]
