from typing import Optional, Dict, Any, List, Union
from datetime import datetime
from pydantic import BaseModel, EmailStr, model_validator
from app.models.customer import CustomerStatus


class CustomerBase(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    company: str
    industry: str
    status: CustomerStatus = CustomerStatus.ACTIVE
    owner_id: Optional[str] = None
    notes: Optional[str] = None


class CustomerCreate(BaseModel):
    name: str
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    company: Optional[str] = None
    company_name: Optional[str] = None
    domain: Optional[str] = None
    industry: Optional[str] = "Technology"
    tier: Optional[str] = "standard"
    mrr: Optional[float] = 0.0
    status: CustomerStatus = CustomerStatus.ACTIVE
    owner_id: Optional[str] = None
    notes: Optional[str] = None

    @model_validator(mode="before")
    @classmethod
    def normalize_fields(cls, data: Any) -> Any:
        if isinstance(data, dict):
            # Company name fallback
            if not data.get("company") and data.get("company_name"):
                data["company"] = data["company_name"]
            elif not data.get("company"):
                data["company"] = "General Account"

            # Email fallback if missing from UI
            if not data.get("email") or "@" not in str(data.get("email")):
                raw_domain = str(data.get("domain") or "").strip()
                domain = raw_domain if raw_domain and "." in raw_domain else "company.internal"
                raw_name = str(data.get("name") or "").strip()
                import re
                clean_name = re.sub(r"[^a-zA-Z0-9]+", ".", raw_name).strip(".").lower()
                if not clean_name:
                    clean_name = "contact"
                data["email"] = f"{clean_name}@{domain}"

            # Industry fallback
            if not data.get("industry"):
                data["industry"] = "Technology"
        return data


class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    company: Optional[str] = None
    industry: Optional[str] = None
    status: Optional[CustomerStatus] = None
    owner_id: Optional[str] = None
    notes: Optional[str] = None
    churn_risk_score: Optional[float] = None
    churn_risk_source: Optional[str] = None
    shap_factors: Optional[Union[Dict[str, Any], List[Any]]] = None
    segment_label: Optional[str] = None


class CustomerResponse(CustomerBase):
    id: str
    churn_risk_score: float
    churn_risk_source: str
    shap_factors: Optional[Union[Dict[str, Any], List[Any]]] = None
    segment_label: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class CustomerConvertRequest(BaseModel):
    lead_id: str
    opportunity_title: Optional[str] = None
    opportunity_value: Optional[float] = 0.0
