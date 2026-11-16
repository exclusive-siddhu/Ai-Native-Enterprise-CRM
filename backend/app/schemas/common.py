import enum
from typing import Generic, TypeVar, List, Optional
from pydantic import BaseModel

T = TypeVar("T")


class SourceType(str, enum.Enum):
    RULE_BASED = "rule_based"
    STATISTICAL = "statistical"
    ML_MODEL = "ml_model"
    LLM = "llm"


class PaginatedResponse(BaseModel, Generic[T]):
    items: List[T]
    total: int
    page: int
    page_size: int
    total_pages: int


class MessageResponse(BaseModel):
    message: str
    success: bool = True
