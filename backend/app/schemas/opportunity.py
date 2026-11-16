from typing import Optional
from datetime import datetime, date
from pydantic import BaseModel
from app.models.opportunity import OpportunityStage, OpportunityOutcome


class OpportunityBase(BaseModel):
    title: str
    lead_id: Optional[str] = None
    customer_id: Optional[str] = None
    stage: OpportunityStage = OpportunityStage.DISCOVERY
    value: float = 0.0
    expected_close_date: Optional[date] = None
    outcome: OpportunityOutcome = OpportunityOutcome.OPEN
    owner_id: Optional[str] = None


class OpportunityCreate(OpportunityBase):
    pass


class OpportunityUpdate(BaseModel):
    title: Optional[str] = None
    lead_id: Optional[str] = None
    customer_id: Optional[str] = None
    stage: Optional[OpportunityStage] = None
    value: Optional[float] = None
    expected_close_date: Optional[date] = None
    outcome: Optional[OpportunityOutcome] = None
    owner_id: Optional[str] = None


class OpportunityResponse(OpportunityBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
