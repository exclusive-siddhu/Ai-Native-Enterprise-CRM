from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from app.agents.tools.sales_tools import get_opportunities, get_delayed_deals, draft_followup_plan
from app.core.logging import logger


class SalesIntelligenceAgent:
    name = "sales_intelligence"
    description = "Tracks pipeline velocity, bottlenecks, delayed opportunities, and drafts follow-up plans."

    @classmethod
    def run(
        cls,
        db: Session,
        user_id: str,
        prompt: str,
        target_lead_ids: List[str] = None,
        tool_call_logger: Optional[Any] = None,
    ) -> Dict[str, Any]:
        logger.info("Running %s: %s", cls.name, prompt)
        
        # 1. Fetch opportunities
        opps = get_opportunities(db)
        if tool_call_logger:
            tool_call_logger(
                tool_name="get_opportunities",
                arguments={"stage": None},
                result_summary=f"Retrieved {len(opps)} pipeline opportunities",
                status="success",
            )

        # 2. Check delayed deals
        delayed = get_delayed_deals(db)
        if tool_call_logger:
            tool_call_logger(
                tool_name="get_delayed_deals",
                arguments={},
                result_summary=f"Identified {len(delayed)} delayed deal(s)",
                status="success",
            )
        
        total_val = sum(o.get("value", 0) for o in opps)
        stage_counts = {}
        for o in opps:
            st = o.get("stage", "unknown").capitalize()
            stage_counts[st] = stage_counts.get(st, 0) + 1

        stage_breakdown = ", ".join([f"{k}: {v}" for k, v in stage_counts.items()]) if stage_counts else "No active deals"

        delayed_details = []
        for d in delayed[:3]:
            delayed_details.append(f"• **{d.get('title')}** (${d.get('value', 0):,.2f}) — Stage: {d.get('stage')} (Expected close: {d.get('expected_close_date')})")
        delayed_str = "\n".join(delayed_details) if delayed_details else "• No delayed deals detected. Pipeline velocity is on schedule."

        leads = target_lead_ids or []
        plan = draft_followup_plan(
            lead_ids=leads,
            agenda="Discovery demo follow-up & executive contract discussion",
        )
        if leads and tool_call_logger:
            tool_call_logger(
                tool_name="draft_followup_plan",
                arguments={"lead_ids": leads, "agenda": "Discovery demo follow-up"},
                result_summary=f"Structured follow-up plan for {len(leads)} lead(s)",
                status="success",
            )

        summary_text = (
            f"### Sales Pipeline Intelligence Report\n\n"
            f"• **Active Opportunities**: {len(opps)} deal(s) with total pipeline value of **${total_val:,.2f}**\n"
            f"• **Stage Distribution**: {stage_breakdown}\n"
            f"• **Delayed/Stalled Deals ({len(delayed)})**:\n{delayed_str}\n\n"
            f"🎯 *Strategy*: Focus sales rep efforts on unblocking stalled deals in negotiation and closing stages."
        )

        return {
            "agent": cls.name,
            "status": "success",
            "total_value": total_val,
            "opportunities_count": len(opps),
            "delayed_opportunities_count": len(delayed),
            "delayed_deals": delayed,
            "stage_distribution": stage_counts,
            "followup_plan": plan,
            "summary": summary_text,
            "response": summary_text,
        }


sales_agent = SalesIntelligenceAgent()

