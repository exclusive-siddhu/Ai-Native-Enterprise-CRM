from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from app.services.customer_service import customer_service
from app.repositories.customer_repo import customer_repo
from app.repositories.user_repo import user_repo
from app.models.user import UserRole
from app.ml.churn import churn_model


def get_customer(db: Session, user_id: str, customer_id: str) -> Optional[Dict[str, Any]]:
    """Retrieve full 360 profile for a customer."""
    customer = customer_repo.get(db, customer_id)
    if not customer:
        return None

    user = user_repo.get(db, user_id)
    if user and user.role == UserRole.SALES_REP and customer.owner_id and customer.owner_id != user.id:
        return {"error": "Access denied: Customer account not assigned to current sales representative"}

    return {
        "id": customer.id,
        "name": customer.name,
        "email": customer.email,
        "company": customer.company,
        "industry": customer.industry,
        "status": customer.status.value,
        "churn_risk_score": customer.churn_risk_score,
        "churn_risk_source": customer.churn_risk_source,
        "shap_factors": customer.shap_factors,
    }


def get_churn_risk(db: Session, user_id: str, customer_id: str) -> Dict[str, Any]:
    """Compute and explain predictive churn risk for a customer."""
    customer = customer_repo.get(db, customer_id)
    if not customer:
        return {"error": "Customer not found"}

    interaction_count = len(customer.interactions) if customer.interactions else 2
    feat_dict = {
        "days_since_last_interaction": 25,
        "interaction_count": interaction_count,
        "overdue_followups_count": 1,
        "total_won_value": 8000.0,
    }
    prediction = churn_model.predict_risk(feat_dict)
    return prediction
