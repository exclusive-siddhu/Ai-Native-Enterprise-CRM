from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.deps import get_current_user, require_role
from app.repositories.user_repo import user_repo
from app.models.user import User, UserRole
from app.schemas.auth import UserResponse, UserCreate
from app.core.security import hash_password

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("", response_model=List[UserResponse])
def list_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.ADMIN, UserRole.MANAGER])),
):
    """List team users (admin and manager only)."""
    return user_repo.get_multi(db, limit=100)


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(
    user_in: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.ADMIN])),
):
    """Create a new user account (admin only)."""
    existing = user_repo.get_by_email(db, user_in.email)
    if existing:
        raise HTTPException(status_code=400, detail="User with this email already exists")

    data = user_in.model_dump()
    data["password_hash"] = hash_password(data.pop("password"))
    return user_repo.create(db, data)
