from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy import select, func
from app.repositories.base import BaseRepository
from app.models.user import User


class UserRepository(BaseRepository[User]):
    def __init__(self):
        super().__init__(User)

    def get_by_email(self, db: Session, email: str) -> Optional[User]:
        clean_email = (email or "").strip().lower()
        stmt = select(User).where(func.lower(User.email) == clean_email)
        return db.execute(stmt).scalar_one_or_none()


user_repo = UserRepository()
