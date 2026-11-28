from typing import Optional
from pydantic import BaseModel, EmailStr
from app.models.user import UserRole


class RegisterRequest(BaseModel):
    fullName: str
    email: EmailStr
    password: str
    confirmPassword: str
    role: str = "sales_rep"
    inviteCode: Optional[str] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: UserRole
    user_id: str
    full_name: str
    user: Optional[dict] = None


class UserMeResponse(BaseModel):
    id: str
    email: str
    full_name: str
    fullName: Optional[str] = None
    role: UserRole
    is_active: bool
    user: Optional[dict] = None

    class Config:
        from_attributes = True


class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    role: UserRole = UserRole.SALES_REP


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None


class UserResponse(BaseModel):
    id: str
    email: str
    full_name: str
    role: UserRole
    is_active: bool

    class Config:
        from_attributes = True


class ChangePasswordRequest(BaseModel):
    current_password: Optional[str] = None
    currentPassword: Optional[str] = None
    new_password: Optional[str] = None
    newPassword: Optional[str] = None
    confirm_password: Optional[str] = None
    confirmPassword: Optional[str] = None

    def get_current_password(self) -> str:
        return (self.current_password or self.currentPassword or "").strip()

    def get_new_password(self) -> str:
        return (self.new_password or self.newPassword or "").strip()

    def get_confirm_password(self) -> str:
        return (self.confirm_password or self.confirmPassword or "").strip()


class UserAccountItem(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    is_active: bool
    created_at: Optional[str] = None


class UsersStatsResponse(BaseModel):
    total_users: int
    active_users: int
    by_role: dict[str, int]
    users: list[UserAccountItem]

