from typing import Generator, Optional, List
from fastapi import Depends, HTTPException, status, Request, Header
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.config import settings
from app.core.security import decode_access_token
from app.repositories.user_repo import user_repo
from app.models.user import User, UserRole


def get_current_user(
    request: Request,
    db: Session = Depends(get_db)
) -> User:
    """Extract authenticated user from httpOnly cookie or Authorization Bearer header."""
    token = None
    # 1. Check httpOnly cookie first
    if settings.COOKIE_NAME in request.cookies:
        token = request.cookies.get(settings.COOKIE_NAME)
    
    # 2. Check Authorization Bearer header fallback
    auth_header = request.headers.get("Authorization")
    if not token and auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]

    # 3. Check internal X-Service-Token (e.g. MCP server)
    service_token = request.headers.get("X-Service-Token")
    if not token and service_token and service_token == settings.MCP_SERVICE_TOKEN:
        system_admin = user_repo.get_by_email(db, "admin@crm.internal")
        if system_admin:
            return system_admin

    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials not found",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = decode_access_token(token)
    if not payload or "sub" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id = payload["sub"]
    user = user_repo.get(db, user_id)
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive",
        )

    return user


def require_role(allowed_roles: List[UserRole]):
    """Role-based access control dependency guard."""
    def role_checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access forbidden: requires one of {allowed_roles}",
            )
        return current_user
    return role_checker


def require_service_token(x_service_token: Optional[str] = Header(None)) -> bool:
    """Verify internal service token for MCP server requests."""
    if not x_service_token or x_service_token != settings.MCP_SERVICE_TOKEN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid or missing service token for internal service communication",
        )
    return True
