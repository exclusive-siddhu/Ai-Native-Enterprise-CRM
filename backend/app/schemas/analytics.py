from typing import List, Dict, Any, Optional
from pydantic import BaseModel


class DashboardKPIs(BaseModel):
    total_leads: int
    leads_by_status: Dict[str, int]
    total_customers: int
    active_opportunities: int
    pipeline_total_value: float
    conversion_rate: float
    pending_followups: int
    overdue_followups: int
    high_priority_leads_count: int
    pending_approvals_count: int
    source_type: str = "statistical"


class PipelineStageSummary(BaseModel):
    stage: str
    count: int
    total_value: float


class PipelineKPIsResponse(BaseModel):
    stages: List[PipelineStageSummary]
    total_pipeline_value: float
    delayed_opportunities_count: int
    source_type: str = "statistical"


class SalesKPIsResponse(BaseModel):
    win_rate_percentage: float
    average_deal_size: float
    average_cycle_time_days: float
    delayed_opportunities: List[Dict[str, Any]]
    source_type: str = "statistical"


class ChurnFactor(BaseModel):
    feature_name: str
    impact_score: float
    direction: str  # increases_churn | decreases_churn


class ChurnSummaryResponse(BaseModel):
    at_risk_count: int
    average_churn_probability: float
    top_churn_factors: List[ChurnFactor]
    model_accuracy: float
    source_type: str = "ml_model"


class TopFeatureItem(BaseModel):
    feature: str
    value: float = 0.0
    impact: float = 0.0
    direction: str = "increases_risk"


class ChurnSHAPExplanationResponse(BaseModel):
    customer_id: str
    customer_name: str
    churn_probability: float
    risk_category: str
    top_features: List[TopFeatureItem] = []
    baseline_risk: float = 0.22
    source_type: str = "ml_model"
