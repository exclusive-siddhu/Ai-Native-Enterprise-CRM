from typing import Optional
from sqlalchemy.orm import Session
from app.repositories.user_repo import user_repo
from app.models.user import User, UserRole
from app.core.security import verify_password, hash_password, create_access_token
from app.schemas.auth import LoginRequest, TokenResponse


class AuthService:
    @staticmethod
    def authenticate_user(db: Session, login_data: LoginRequest) -> Optional[User]:
        clean_email = (login_data.email or "").strip().lower()
        user = user_repo.get_by_email(db, clean_email)
        if not user or not user.is_active:
            return None
        if not verify_password(login_data.password, user.password_hash):
            return None
        return user

    @staticmethod
    def create_user_token(user: User) -> TokenResponse:
        token = create_access_token(
            data={"sub": user.id, "email": user.email, "role": user.role.value}
        )
        return TokenResponse(
            access_token=token,
            role=user.role,
            user_id=user.id,
            full_name=user.full_name,
        )


auth_service = AuthService()
