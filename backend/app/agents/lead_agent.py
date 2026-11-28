from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from app.agents.tools.lead_tools import get_leads, get_lead_details
from app.core.logging import logger


class LeadIntelligenceAgent:
    name = "lead_intelligence"
    description = "Analyzes, evaluates, and prioritizes sales leads using scoring and interaction history."

    @classmethod
    def run(
        cls,
        db: Session,
        user_id: str,
        prompt: str,
        tool_call_logger: Optional[Any] = None,
    ) -> Dict[str, Any]:
        logger.info("Running %s for user %s: %s", cls.name, user_id, prompt)
        
        # 1. Fetch relevant leads
        leads = get_leads(db=db, user_id=user_id, limit=10)
        if tool_call_logger:
            tool_call_logger(
                tool_name="get_leads",
                arguments={"user_id": user_id, "limit": 10},
                result_summary=f"Retrieved {len(leads)} active leads",
                status="success",
            )
        
        # 2. Filter high priority / hot leads
        hot_leads = [l for l in leads if l.get("priority") == "hot" or (l.get("score") and l.get("score") >= 70)]
        
        lead_items = []
        for l in (hot_leads if hot_leads else leads)[:4]:
            lead_items.append(f"• **{l.get('name')}** ({l.get('company')}) — Score: `{l.get('score', 0)}/100` · Priority: `{l.get('priority', 'medium').upper()}`")
        lead_str = "\n".join(lead_items) if lead_items else "• No matching leads found in current view."

        summary = (
            f"### Lead Intelligence Report\n\n"
            f"• **Total Evaluated**: {len(leads)} lead(s) analyzed.\n"
            f"• **Hot / High-Priority Targets**: {len(hot_leads)} identified.\n\n"
            f"**Key Prospects:**\n{lead_str}\n\n"
            f"💡 *Actionable Insight*: High-scoring leads should be contacted within 24 hours to maximize deal conversion probability."
        )

        return {
            "agent": cls.name,
            "status": "success",
            "summary": summary,
            "response": summary,
            "hot_leads": hot_leads,
            "all_leads_sample": leads[:5],
        }


lead_agent = LeadIntelligenceAgent()

