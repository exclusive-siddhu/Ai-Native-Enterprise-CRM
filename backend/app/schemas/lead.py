from typing import Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel, EmailStr
from app.models.lead import LeadStatus, LeadPriority


class LeadBase(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    phone: Optional[str] = None
    company: str
    industry: str
    source: str = "Website"
    status: LeadStatus = LeadStatus.NEW
    owner_id: Optional[str] = None
    notes: Optional[str] = None


class LeadCreate(LeadBase):
    pass


class LeadUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    company: Optional[str] = None
    industry: Optional[str] = None
    source: Optional[str] = None
    status: Optional[LeadStatus] = None
    score: Optional[float] = None
    priority: Optional[LeadPriority] = None
    score_source: Optional[str] = None
    score_factors: Optional[Dict[str, Any]] = None
    owner_id: Optional[str] = None
    notes: Optional[str] = None


class LeadResponse(LeadBase):
    id: str
    score: float
    priority: LeadPriority
    score_source: str
    score_factors: Optional[Dict[str, Any]] = None
    converted_customer_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class LeadScoreExplainResponse(BaseModel):
    lead_id: str
    score: float
    priority: LeadPriority
    score_source: str
    factors: Dict[str, Any]
    recommendation: str
