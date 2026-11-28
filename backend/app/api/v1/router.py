from fastapi import APIRouter
from app.api.v1 import (
    auth,
    users,
    dashboard,
    leads,
    customers,
    opportunities,
    interactions,
    followups,
    scoring,
    analytics,
    knowledge,
    agents,
    approvals,
    assistant_actions,
)

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(dashboard.router)
api_router.include_router(leads.router)
api_router.include_router(customers.router)
api_router.include_router(opportunities.router)
api_router.include_router(interactions.router)
api_router.include_router(followups.router)
api_router.include_router(scoring.router)
api_router.include_router(analytics.router)
api_router.include_router(knowledge.router)
api_router.include_router(agents.router)
api_router.include_router(approvals.router)
api_router.include_router(assistant_actions.router)
