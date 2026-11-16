from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.deps import get_current_user
from app.services.analytics_service import analytics_service
from app.schemas.analytics import PipelineKPIsResponse, SalesKPIsResponse, ChurnSummaryResponse
from app.models.user import User

router = APIRouter(prefix="/analytics", tags=["Analytics & KPIs"])


@router.get("/pipeline", response_model=PipelineKPIsResponse)
def get_pipeline_kpis(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve opportunity stage breakdowns and delayed opportunity counts."""
    return analytics_service.get_pipeline_kpis(db)


@router.get("/sales-kpis", response_model=SalesKPIsResponse)
def get_sales_kpis(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve sales team velocity metrics: win rate, cycle time, deal size."""
    return analytics_service.get_sales_kpis(db)


@router.get("/churn", response_model=ChurnSummaryResponse)
def get_churn_kpis(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve predictive churn risk summary and SHAP factor weights."""
    return analytics_service.get_churn_kpis(db)
