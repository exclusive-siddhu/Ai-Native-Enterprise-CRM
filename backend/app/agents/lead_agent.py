from typing import Dict, Any, List
from sqlalchemy.orm import Session
from app.agents.tools.lead_tools import get_leads, get_lead_details
from app.core.logging import logger


class LeadIntelligenceAgent:
    name = "lead_intelligence"
    description = "Analyzes, evaluates, and prioritizes sales leads using scoring and interaction history."

    @classmethod
    def run(cls, db: Session, user_id: str, prompt: str) -> Dict[str, Any]:
        logger.info("Running %s for user %s: %s", cls.name, user_id, prompt)
        
        # 1. Fetch relevant leads
        leads = get_leads(db=db, user_id=user_id, limit=5)
        
        # 2. Filter high priority / hot leads
        hot_leads = [l for l in leads if l.get("priority") == "hot" or l.get("score", 0) >= 70]
        
        summary = (
            f"Analyzed {len(leads)} leads. Identified {len(hot_leads)} hot priority target(s) "
            f"exceeding the quality threshold."
        )

        return {
            "agent": cls.name,
            "status": "success",
            "summary": summary,
            "hot_leads": hot_leads,
            "all_leads_sample": leads[:3],
        }


lead_agent = LeadIntelligenceAgent()
