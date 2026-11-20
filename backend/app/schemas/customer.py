from typing import Optional, Dict, Any, List, Union
from datetime import datetime
from pydantic import BaseModel, EmailStr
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


class CustomerCreate(CustomerBase):
    pass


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
