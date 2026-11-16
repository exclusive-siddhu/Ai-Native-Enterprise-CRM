from typing import Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import select, func, and_
from app.repositories.lead_repo import lead_repo
from app.repositories.customer_repo import customer_repo
from app.repositories.opportunity_repo import opportunity_repo
from app.repositories.followup_repo import followup_repo
from app.repositories.approval_repo import approval_repo
from app.models.lead import Lead, LeadStatus, LeadPriority
from app.models.opportunity import Opportunity, OpportunityOutcome
from app.models.followup import Followup, FollowupStatus
from app.models.approval import Approval, ApprovalStatus
from app.schemas.analytics import DashboardKPIs


class DashboardService:
    @staticmethod
    def get_summary(db: Session) -> DashboardKPIs:
        total_leads = lead_repo.count(db)
        leads_by_status = lead_repo.count_by_status(db)
        total_customers = customer_repo.count(db)

        # Opportunities
        active_opps_stmt = select(func.count(Opportunity.id)).where(Opportunity.outcome == OpportunityOutcome.OPEN)
        active_opps = db.execute(active_opps_stmt).scalar() or 0
        pipeline_total_val = opportunity_repo.get_total_pipeline_value(db)

        # Conversion rate
        converted_count = leads_by_status.get(LeadStatus.CONVERTED.value, 0)
        conversion_rate = (converted_count / total_leads * 100.0) if total_leads > 0 else 0.0

        # Followups
        pending_followups = len(followup_repo.get_pending(db))
        overdue_followups = len(followup_repo.get_overdue(db))

        # High priority leads
        hot_leads_stmt = select(func.count(Lead.id)).where(Lead.priority == LeadPriority.HOT)
        high_pri_count = db.execute(hot_leads_stmt).scalar() or 0

        # Pending approvals
        pending_appr_stmt = select(func.count(Approval.id)).where(Approval.status == ApprovalStatus.PENDING)
        pending_appr_count = db.execute(pending_appr_stmt).scalar() or 0

        return DashboardKPIs(
            total_leads=total_leads,
            leads_by_status=leads_by_status,
            total_customers=total_customers,
            active_opportunities=active_opps,
            pipeline_total_value=round(pipeline_total_val, 2),
            conversion_rate=round(conversion_rate, 1),
            pending_followups=pending_followups,
            overdue_followups=overdue_followups,
            high_priority_leads_count=high_pri_count,
            pending_approvals_count=pending_appr_count,
            source_type="statistical",
        )


dashboard_service = DashboardService()
