from fastapi import APIRouter, Depends, HTTPException, status, Response
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.deps import get_current_user
from app.core.config import settings
from app.services.auth_service import auth_service
from app.schemas.auth import LoginRequest, TokenResponse, UserMeResponse
from app.schemas.common import MessageResponse
from app.models.user import User

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login", response_model=TokenResponse)
def login(login_data: LoginRequest, response: Response, db: Session = Depends(get_db)):
    """Authenticate user, set httpOnly cookie, and return token."""
    user = auth_service.authenticate_user(db, login_data)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )

    token_res = auth_service.create_user_token(user)

    # Set secure httpOnly cookie
    response.set_cookie(
        key=settings.COOKIE_NAME,
        value=token_res.access_token,
        httponly=True,
        max_age=settings.JWT_EXPIRE_MINUTES * 60,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
    )
    return token_res


@router.post("/logout", response_model=MessageResponse)
def logout(response: Response):
    """Log out current user by clearing httpOnly authentication cookie."""
    response.delete_cookie(key=settings.COOKIE_NAME)
    return MessageResponse(message="Successfully logged out")


@router.get("/me", response_model=UserMeResponse)
def get_current_user_profile(current_user: User = Depends(get_current_user)):
    """Get authenticated user profile."""
    return current_user
