from typing import Dict, Any
from sqlalchemy.orm import Session
from app.repositories.customer_repo import customer_repo
from app.agents.tools.customer_tools import get_customer, get_churn_risk
from app.models.customer import CustomerStatus


class CustomerIntelligenceAgent:
    name = "customer_intelligence"
    description = "Monitors customer health, retention trends, and predictive churn factors using SHAP."

    @classmethod
    def run(cls, db: Session, user_id: str, prompt: str) -> Dict[str, Any]:
        customers = customer_repo.get_multi(db, limit=5)
        at_risk = [c for c in customers if c.status == CustomerStatus.AT_RISK or c.churn_risk_score >= 0.5]

        return {
            "agent": cls.name,
            "status": "success",
            "total_evaluated": len(customers),
            "at_risk_count": len(at_risk),
            "at_risk_samples": [
                {"id": c.id, "name": c.name, "company": c.company, "risk": c.churn_risk_score}
                for c in at_risk
            ],
            "recommendation": "Initiate executive outreach for accounts exceeding 0.5 churn risk.",
        }


customer_agent = CustomerIntelligenceAgent()
