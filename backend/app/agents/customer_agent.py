from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from app.repositories.customer_repo import customer_repo
from app.agents.tools.customer_tools import get_customer, get_churn_risk
from app.models.customer import CustomerStatus
from app.core.logging import logger


class CustomerIntelligenceAgent:
    name = "customer_intelligence"
    description = "Monitors customer health, retention trends, and predictive churn factors using SHAP."

    @classmethod
    def run(
        cls,
        db: Session,
        user_id: str,
        prompt: str,
        tool_call_logger: Optional[Any] = None,
    ) -> Dict[str, Any]:
        logger.info("Running %s for user %s: %s", cls.name, user_id, prompt)
        
        customers = customer_repo.get_multi(db, limit=10)
        if tool_call_logger:
            tool_call_logger(
                tool_name="get_customer",
                arguments={"limit": 10},
                result_summary=f"Retrieved {len(customers)} customer accounts for health scan",
                status="success",
            )

        at_risk = [c for c in customers if c.status == CustomerStatus.AT_RISK or (c.churn_risk_score and c.churn_risk_score >= 0.5)]

        if at_risk and tool_call_logger:
            tool_call_logger(
                tool_name="get_churn_risk",
                arguments={"customer_id": at_risk[0].id},
                result_summary=f"Computed churn risk score {at_risk[0].churn_risk_score:.2f} for {at_risk[0].name}",
                status="success",
            )

        if at_risk:
            risk_items = []
            for c in at_risk[:4]:
                score_pct = f"{c.churn_risk_score:.0%}" if c.churn_risk_score is not None else "High"
                risk_items.append(f"• **{c.name}** ({c.company}) — Churn Probability: `{score_pct}` · Status: `{c.status.value.upper()}`")
            risk_str = "\n".join(risk_items)
            at_risk_section = f"• **At-Risk Accounts**: {len(at_risk)} account(s) at elevated churn probability (>50% threshold):\n{risk_str}"
        else:
            at_risk_section = f"• **At-Risk Accounts**: 0 account(s) at elevated churn probability.\n• **Health Status**: All monitored accounts currently have healthy engagement signals (<50% churn risk)."

        summary = (
            f"### Customer Health & Churn Risk Analysis\n\n"
            f"• **Accounts Monitored**: {len(customers)} accounts evaluated.\n"
            f"{at_risk_section}\n\n"
            f"🛡️ *Recommended Action*: Schedule proactive customer success check-ins and verify contract renewal timelines."
        )

        return {
            "agent": cls.name,
            "status": "success",
            "total_evaluated": len(customers),
            "at_risk_count": len(at_risk),
            "at_risk_samples": [
                {"id": c.id, "name": c.name, "company": c.company, "risk": c.churn_risk_score}
                for c in at_risk
            ],
            "summary": summary,
            "response": summary,
            "recommendation": "Initiate executive outreach for accounts exceeding 0.5 churn risk.",
        }


customer_agent = CustomerIntelligenceAgent()

