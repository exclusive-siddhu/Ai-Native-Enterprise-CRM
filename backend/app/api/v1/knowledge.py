import os
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.deps import get_current_user
from app.core.config import settings
from app.repositories.document_repo import document_repo, document_chunk_repo
from app.models.document import Document, DocumentChunk, DocumentStatus
from app.models.user import User
from app.schemas.document import DocumentResponse, KnowledgeQueryRequest, KnowledgeQueryResponse
from app.rag.loaders import load_document_text
from app.rag.chunker import split_text_into_chunks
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
        # Extract text & chunk
        text = load_document_text(dest_path, filename)
        chunks = split_text_into_chunks(text)

        for chunk_data in chunks:
            emb = generate_embedding(chunk_data["text"])
            document_chunk_repo.create(
                db,
                {
                    "document_id": doc.id,
                    "chunk_index": chunk_data["chunk_index"],
                    "text_content": chunk_data["text"],
                    "embedding": emb,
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
    """List uploaded customer and business documents."""
    if customer_id:
        docs = document_repo.get_by_customer(db, customer_id)
    else:
        docs = document_repo.get_multi(db)
    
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
    current_user: User = Depends(get_current_user),
):
    """
    Execute grounded RAG search with citations and anti-hallucination defense.
    Returns source references or 'Information not found in available documents'.
    """
    return answer_knowledge_query(
        db=db,
        query=query_req.query,
        customer_id=query_req.customer_id,
        top_k=query_req.top_k,
    )
