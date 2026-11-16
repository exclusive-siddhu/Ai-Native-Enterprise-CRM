from typing import Dict, Any, List
from sqlalchemy.orm import Session
from app.agents.tools.sales_tools import get_delayed_deals, draft_followup_plan
from app.core.logging import logger


class SalesIntelligenceAgent:
    name = "sales_intelligence"
    description = "Tracks pipeline velocity, bottlenecks, delayed opportunities, and drafts follow-up plans."

    @classmethod
    def run(cls, db: Session, user_id: str, prompt: str, target_lead_ids: List[str] = None) -> Dict[str, Any]:
        logger.info("Running %s: %s", cls.name, prompt)
        delayed = get_delayed_deals(db)
        
        leads = target_lead_ids or []
        plan = draft_followup_plan(
            lead_ids=leads,
            agenda="Discovery demo follow-up & executive contract discussion"
        )

        return {
            "agent": cls.name,
            "status": "success",
            "delayed_opportunities_count": len(delayed),
            "followup_plan": plan,
            "summary": f"Detected {len(delayed)} delayed opportunity deal(s). Prepared actionable follow-up plan for {len(leads)} lead(s).",
        }


sales_agent = SalesIntelligenceAgent()
