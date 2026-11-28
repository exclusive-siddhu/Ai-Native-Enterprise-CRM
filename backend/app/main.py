import re
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.core.config import settings
from app.core.logging import logger
from app.db.base import Base
from app.db.session import engine, SessionLocal
from app.api.v1.router import api_router
from app.observability.tracing import setup_observability
from app.db.seed import seed_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Initializing AI-Native CRM backend services...")
    if settings.ENVIRONMENT != "test":
        setup_observability()
    yield
    # Shutdown
    logger.info("Shutting down AI-Native CRM backend services...")


app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Enterprise CRM system augmented with Google ADK agents, RAG, and explainable ML.",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_origin_regex=settings.CORS_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Ensure unhandled exceptions return safe JSON with CORS headers instead of opaque browser network errors."""
    logger.exception("Unhandled error on %s %s: %s", request.method, request.url.path, type(exc).__name__)
    headers = {}
    origin = request.headers.get("origin")
    if origin and (
        origin in settings.CORS_ORIGINS
        or (settings.CORS_ORIGIN_REGEX and re.match(settings.CORS_ORIGIN_REGEX, origin))
    ):
        headers["Access-Control-Allow-Origin"] = origin
        headers["Access-Control-Allow-Credentials"] = "true"
        headers["Vary"] = "Origin"
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected server error occurred. Please try again."},
        headers=headers,
    )

# Favicon handler to avoid 404 noise
@app.get("/favicon.ico", include_in_schema=False)
def favicon():
    from fastapi import Response
    return Response(status_code=204)

# Root health check endpoint
@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "environment": settings.ENVIRONMENT,
        "version": "1.0.0",
    }


# Mount auth router under /api as well as /api/v1
from app.api.v1.auth import router as auth_router
app.include_router(auth_router, prefix="/api")

# Mount API v1 router
app.include_router(api_router)
