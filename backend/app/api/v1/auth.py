from fastapi import APIRouter, Depends, HTTPException, status, Response
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.deps import get_current_user
from app.core.config import settings
from app.core.security import hash_password, verify_password
from app.repositories.user_repo import user_repo
from app.services.auth_service import auth_service
from app.schemas.auth import (
    LoginRequest,
    RegisterRequest,
    TokenResponse,
    UserMeResponse,
    ChangePasswordRequest,
    UsersStatsResponse,
    UserAccountItem,
)
from app.schemas.common import MessageResponse
from app.models.user import User, UserRole

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(register_data: RegisterRequest, db: Session = Depends(get_db)):
    """Validate input, hash password with bcrypt, and save user."""
    full_name = (register_data.fullName or "").strip()
    email = (register_data.email or "").strip().lower()
    password = register_data.password or ""
    confirm_password = register_data.confirmPassword or ""
    role = (register_data.role or "sales_rep").lower().strip()
    invite_code = (register_data.inviteCode or "").strip()

    if not full_name or not email or not password or not role:
        raise HTTPException(status_code=400, detail="All fields are required")

    if len(password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")

    if password != confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match")

    VALID_ROLES = ["admin", "sales_manager", "manager", "sales_rep"]
    if role not in VALID_ROLES:
        raise HTTPException(status_code=400, detail="Invalid role. Supported roles: admin, sales_manager, sales_rep")

    INVITE_ONLY_ROLES = ["admin", "sales_manager", "manager"]
    if role in INVITE_ONLY_ROLES:
        if invite_code != settings.ADMIN_INVITE_CODE:
            raise HTTPException(status_code=403, detail="Invalid invite code for this role")

    # Check duplicate email
    existing = user_repo.get_by_email(db, email)
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")

    # Map role to UserRole enum
    role_map = {
        "admin": UserRole.ADMIN,
        "manager": UserRole.MANAGER,
        "sales_manager": UserRole.SALES_MANAGER,
        "sales_rep": UserRole.SALES_REP,
    }
    user_role = role_map.get(role, UserRole.SALES_REP)

    user_data = {
        "email": email,
        "password_hash": hash_password(password),
        "full_name": full_name,
        "role": user_role,
        "is_active": True,
    }
    created_user = user_repo.create(db, user_data)
    return {"message": "Account created", "id": created_user.id}


@router.post("/login", response_model=TokenResponse)
def login(login_data: LoginRequest, response: Response, db: Session = Depends(get_db)):
    """Authenticate user against stored users, set httpOnly cookie, and return user profile."""
    user = auth_service.authenticate_user(db, login_data)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    token_res = auth_service.create_user_token(user)

    # Set secure httpOnly cookie (both settings.COOKIE_NAME and 'token') with 1-day expiry
    max_age_seconds = 24 * 60 * 60
    response.set_cookie(
        key=settings.COOKIE_NAME,
        value=token_res.access_token,
        httponly=True,
        max_age=max_age_seconds,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
    )
    response.set_cookie(
        key="token",
        value=token_res.access_token,
        httponly=True,
        max_age=max_age_seconds,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
    )

    token_res.user = {
        "id": user.id,
        "fullName": user.full_name,
        "email": user.email,
        "role": user.role.value if hasattr(user.role, "value") else str(user.role),
    }
    return token_res


@router.post("/logout", response_model=MessageResponse)
def logout(response: Response):
    """Log out current user by clearing httpOnly authentication cookie."""
    response.delete_cookie(key=settings.COOKIE_NAME, path="/")
    response.delete_cookie(key="token", path="/")
    return MessageResponse(message="Logged out")


@router.get("/me", response_model=UserMeResponse)
def get_current_user_profile(current_user: User = Depends(get_current_user)):
    """Get authenticated user profile."""
    role_val = current_user.role.value if hasattr(current_user.role, "value") else str(current_user.role)
    return UserMeResponse(
        id=current_user.id,
        email=current_user.email,
        full_name=current_user.full_name,
        fullName=current_user.full_name,
        role=current_user.role,
        is_active=current_user.is_active,
        user={
            "id": current_user.id,
            "fullName": current_user.full_name,
            "email": current_user.email,
            "role": role_val,
        },
    )


@router.post("/change-password", response_model=MessageResponse)
def change_password(
    data: ChangePasswordRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Change authenticated user password."""
    cur_pass = data.get_current_password()
    new_pass = data.get_new_password()
    confirm_pass = data.get_confirm_password()

    if not cur_pass or not new_pass or not confirm_pass:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password, new password, and confirmation are required",
        )

    if not verify_password(cur_pass, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect",
        )

    if len(new_pass) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be at least 8 characters long",
        )

    if new_pass != confirm_pass:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password and confirmation do not match",
        )

    if cur_pass == new_pass:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password cannot be the same as the current password",
        )

    current_user.password_hash = hash_password(new_pass)
    db.commit()
    return MessageResponse(message="Password updated successfully")


@router.get("/users-stats", response_model=UsersStatsResponse)
def get_users_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get active users statistics (restricted to manager and admin roles)."""
    user_role_val = (
        current_user.role.value
        if hasattr(current_user.role, "value")
        else str(current_user.role)
    ).lower()

    if user_role_val not in ["admin", "manager", "sales_manager"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access restricted to managers and administrators",
        )

    all_users = db.query(User).all()
    by_role: dict[str, int] = {}
    users_list: list[UserAccountItem] = []
    active_count = 0

    for u in all_users:
        r_val = u.role.value if hasattr(u.role, "value") else str(u.role)
        by_role[r_val] = by_role.get(r_val, 0) + 1
        if u.is_active:
            active_count += 1
        created_str = u.created_at.isoformat() if hasattr(u, "created_at") and u.created_at else None
        users_list.append(
            UserAccountItem(
                id=u.id,
                email=u.email,
                full_name=u.full_name,
                role=r_val,
                is_active=u.is_active,
                created_at=created_str,
            )
        )

    return UsersStatsResponse(
        total_users=len(all_users),
        active_users=active_count,
        by_role=by_role,
        users=users_list,
    )

