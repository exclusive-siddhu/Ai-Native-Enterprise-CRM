from typing import TypeVar, Generic, Type, Optional, List, Any, Dict
from sqlalchemy.orm import Session
from app.repositories.base import BaseRepository
from app.db.base import Base

ModelType = TypeVar("ModelType", bound=Base)


class BaseService(Generic[ModelType]):
    """Generic Service providing business logic scaffolding over repositories."""

    def __init__(self, repo: BaseRepository[ModelType]):
        self.repo = repo

    def get(self, db: Session, id: str) -> Optional[ModelType]:
        return self.repo.get(db, id)

    def get_multi(self, db: Session, skip: int = 0, limit: int = 100) -> List[ModelType]:
        return self.repo.get_multi(db, skip=skip, limit=limit)

    def create(self, db: Session, obj_in: Dict[str, Any]) -> ModelType:
        return self.repo.create(db, obj_in)

    def update(self, db: Session, db_obj: ModelType, obj_in: Dict[str, Any]) -> ModelType:
        return self.repo.update(db, db_obj, obj_in)

    def remove(self, db: Session, id: str) -> Optional[ModelType]:
        return self.repo.remove(db, id)

    def count(self, db: Session) -> int:
        return self.repo.count(db)
