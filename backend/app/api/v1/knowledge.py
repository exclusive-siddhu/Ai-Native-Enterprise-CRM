import os
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.deps import get_current_user
from app.core.rate_limit import rate_limit_ai
from app.core.config import settings
from app.repositories.document_repo import document_repo, document_chunk_repo
from app.models.document import Document, DocumentChunk, DocumentStatus
from app.models.user import User
from app.schemas.document import DocumentResponse, KnowledgeQueryRequest, KnowledgeQueryResponse
from app.schemas.common import MessageResponse
from app.rag.loaders import load_document_pages
from app.rag.chunker import split_pages_into_chunks
from app.rag.embeddings import generate_embedding
from app.rag.qa import answer_knowledge_query
from app.core.logging import logger

router = APIRouter(prefix="/knowledge", tags=["Customer Knowledge (RAG)"])


@router.post("/documents", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
@router.post("/upload", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    customer_id: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Module 8: Upload and index customer proposals, briefs, or meeting notes for RAG Q&A.
    Restricted to PDF and TXT files under 10MB.
    """
    os.makedirs(settings.UPLOADS_DIR, exist_ok=True)
    filename = file.filename or "uploaded_doc.txt"
    dest_path = os.path.join(settings.UPLOADS_DIR, filename)

    # Normalize customer_id to avoid foreign key violations if empty string is passed
    if customer_id and not customer_id.strip():
        customer_id = None

    # Save file to disk
    contents = await file.read()
    if len(contents) > settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB}MB",
        )

    with open(dest_path, "wb") as f:
        f.write(contents)

    # Create document record
    doc = document_repo.create(
        db,
        {
            "customer_id": customer_id,
            "filename": filename,
            "content_type": file.content_type or "text/plain",
            "file_size_bytes": len(contents),
            "file_path": dest_path,
            "uploaded_by": current_user.id,
            "status": DocumentStatus.PROCESSING,
        },
    )

    try:
        # Extract text per page & chunk (~650 chars, 100 overlap)
        pages = load_document_pages(dest_path, filename)
        chunks = split_pages_into_chunks(pages)

        for chunk_data in chunks:
            emb = generate_embedding(chunk_data["text"])
            document_chunk_repo.create(
                db,
                {
                    "document_id": doc.id,
                    "chunk_index": chunk_data["chunk_index"],
                    "text_content": chunk_data["text"],
                    "embedding": emb,
                    "metadata_info": chunk_data.get("metadata_info"),
                },
            )

        doc.status = DocumentStatus.INDEXED
        db.commit()
        db.refresh(doc)
        logger.info("Successfully indexed %d chunks for document %s", len(chunks), doc.filename)

        res = DocumentResponse.model_validate(doc)
        res.chunk_count = len(chunks)
        return res

    except Exception as exc:
        doc.status = DocumentStatus.FAILED
        db.commit()
        logger.error("Failed to process document %s: %s", filename, exc)
        raise HTTPException(status_code=400, detail=f"Processing failed: {str(exc)}")


@router.get("/documents", response_model=List[DocumentResponse])
def list_documents(
    customer_id: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List documents uploaded by the currently logged-in user."""
    if customer_id:
        docs = document_repo.get_by_customer(db, customer_id)
    else:
        docs = document_repo.get_multi(db)
    docs = [d for d in docs if d.uploaded_by == current_user.id]

    res = []
    for d in docs:
        r = DocumentResponse.model_validate(d)
        r.chunk_count = len(d.chunks) if d.chunks else 0
        res.append(r)
    return res


@router.post("/query", response_model=KnowledgeQueryResponse)
def query_knowledge_base(
    query_req: KnowledgeQueryRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(rate_limit_ai),
):
    """
    Execute grounded RAG search scoped to the current user's uploaded documents.
    """
    return answer_knowledge_query(
        db=db,
        query=query_req.query,
        customer_id=query_req.customer_id,
        uploaded_by=current_user.id,
        top_k=query_req.top_k,
    )


@router.delete("/documents/{doc_id}", response_model=MessageResponse)
def delete_document(
    doc_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete an indexed RAG document and its associated vector chunks."""
    doc = document_repo.get(db, doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    if doc.uploaded_by != current_user.id:
        raise HTTPException(status_code=403, detail="Forbidden: not permitted to delete another user's document")

    if doc.file_path and os.path.exists(doc.file_path):
        try:
            os.remove(doc.file_path)
        except OSError as exc:
            logger.warning("Could not remove file from disk (%s): %s", doc.filename, exc)

    document_repo.remove(db, doc_id)
    return MessageResponse(message="Document deleted successfully")
