import pytest
from app.rag.chunker import split_text_into_chunks
from app.rag.loaders import load_document_text
from app.rag.qa import answer_knowledge_query
from sqlalchemy.orm import Session
from app.models.document import Document, DocumentChunk, DocumentStatus
from app.rag.embeddings import generate_embedding


def test_split_text_into_chunks():
    sample = "Word " * 500  # 2500 chars
    chunks = split_text_into_chunks(sample, chunk_size=1000, overlap=100)
    assert len(chunks) >= 2
    assert chunks[0]["chunk_index"] == 0
    assert chunks[1]["chunk_index"] == 1


def test_rag_grounded_query_found_and_not_found(db_session: Session):
    # 1. Insert test knowledge doc
    doc = Document(
        filename="Security_Protocol_2026.txt",
        content_type="text/plain",
        file_size_bytes=200,
        file_path="uploads/Security_Protocol_2026.txt",
        status=DocumentStatus.INDEXED,
    )
    db_session.add(doc)
    db_session.commit()

    chunk_text = "All enterprise CRM backups are encrypted with AES-256 and replicated across two availability zones."
    chunk = DocumentChunk(
        document_id=doc.id,
        chunk_index=0,
        text_content=chunk_text,
        embedding=generate_embedding(chunk_text),
    )
    db_session.add(chunk)
    db_session.commit()

    # Query grounded in text
    res_found = answer_knowledge_query(db_session, "How are enterprise backups encrypted?")
    assert res_found.grounded is True
    assert len(res_found.sources) > 0

    # Query unrelated to text -> must return fallback
    res_not_found = answer_knowledge_query(db_session, "What is the capital of Mars?")
    # In mock mode or real mode, either empty or explicit not found
    assert "not found" in res_not_found.answer.lower() or res_not_found.grounded is False
