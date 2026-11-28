from typing import Optional, List, Any
from datetime import datetime
from pydantic import BaseModel, model_validator
from app.models.document import DocumentStatus


class DocumentResponse(BaseModel):
    id: str
    customer_id: Optional[str] = None
    filename: str
    content_type: str
    file_size_bytes: int
    status: DocumentStatus
    uploaded_by: Optional[str] = None
    chunk_count: int = 0
    created_at: datetime

    class Config:
        from_attributes = True


class DocumentChunkResponse(BaseModel):
    id: str
    document_id: str
    chunk_index: int
    text_content: str
    created_at: datetime

    class Config:
        from_attributes = True


class CitationSource(BaseModel):
    document_id: str
    filename: str
    chunk_index: int
    page_number: Optional[int] = None
    similarity_score: float
    snippet: str


class KnowledgeQueryRequest(BaseModel):
    query: str
    customer_id: Optional[str] = None
    top_k: int = 4

    @model_validator(mode="before")
    @classmethod
    def normalize_query_field(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if "query" not in data and "question" in data:
                data["query"] = data["question"]
        return data


class KnowledgeQueryResponse(BaseModel):
    query: str
    answer: str
    sources: List[CitationSource]
    grounded: bool
    source_type: str = "llm"
    timings_ms: Optional[dict[str, float]] = None
