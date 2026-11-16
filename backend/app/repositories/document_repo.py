from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import select
from app.repositories.base import BaseRepository
from app.models.document import Document, DocumentChunk


class DocumentRepository(BaseRepository[Document]):
    def __init__(self):
        super().__init__(Document)

    def get_by_customer(self, db: Session, customer_id: str) -> List[Document]:
        stmt = select(Document).where(Document.customer_id == customer_id).order_by(Document.created_at.desc())
        return list(db.execute(stmt).scalars().all())


class DocumentChunkRepository(BaseRepository[DocumentChunk]):
    def __init__(self):
        super().__init__(DocumentChunk)

    def get_by_document(self, db: Session, document_id: str) -> List[DocumentChunk]:
        stmt = select(DocumentChunk).where(DocumentChunk.document_id == document_id).order_by(DocumentChunk.chunk_index.asc())
        return list(db.execute(stmt).scalars().all())


document_repo = DocumentRepository()
document_chunk_repo = DocumentChunkRepository()
