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


def test_embedding_failure_without_fake_flag(db_session: Session, monkeypatch):
    from app.core.config import settings
    from app.rag.embeddings import EmbeddingError

    monkeypatch.setattr(settings, "ALLOW_FAKE_EMBEDDINGS", False)
    monkeypatch.setattr(settings, "MOCK_LLM", True)

    with pytest.raises(EmbeddingError):
        generate_embedding("test query")

    res = answer_knowledge_query(db_session, "test query")
    assert res.grounded is False
    assert "could not search" in res.answer.lower()


def test_rag_isolated_by_uploader(client, db_session, admin_headers, rep_headers):
    from app.models.user import User

    admin = db_session.query(User).filter(User.email == "test_admin@crm.internal").first()
    rep = db_session.query(User).filter(User.email == "test_rep@crm.internal").first()

    doc_rep = Document(
        filename="Rep_Secret_Notes.txt",
        content_type="text/plain",
        file_size_bytes=120,
        file_path="uploads/Rep_Secret_Notes.txt",
        uploaded_by=rep.id,
        status=DocumentStatus.INDEXED,
    )
    doc_admin = Document(
        filename="Admin_Playbook.txt",
        content_type="text/plain",
        file_size_bytes=120,
        file_path="uploads/Admin_Playbook.txt",
        uploaded_by=admin.id,
        status=DocumentStatus.INDEXED,
    )
    db_session.add_all([doc_rep, doc_admin])
    db_session.commit()

    txt_rep = "Rep confidential SLA backup encryption note."
    txt_admin = "Admin internal enterprise SLA policy."
    db_session.add_all([
        DocumentChunk(document_id=doc_rep.id, chunk_index=0, text_content=txt_rep, embedding=generate_embedding(txt_rep)),
        DocumentChunk(document_id=doc_admin.id, chunk_index=0, text_content=txt_admin, embedding=generate_embedding(txt_admin)),
    ])
    db_session.commit()

    # Rep only sees their own document
    rep_docs = client.get("/api/v1/knowledge/documents", headers=rep_headers).json()
    assert any(d["id"] == doc_rep.id for d in rep_docs)
    assert all(d["id"] != doc_admin.id for d in rep_docs)

    # Admin only sees their own document
    admin_docs = client.get("/api/v1/knowledge/documents", headers=admin_headers).json()
    assert any(d["id"] == doc_admin.id for d in admin_docs)
    assert all(d["id"] != doc_rep.id for d in admin_docs)

    # Admin cannot delete Rep's document (403)
    del_res = client.delete(f"/api/v1/knowledge/documents/{doc_rep.id}", headers=admin_headers)
    assert del_res.status_code == 403

    # Rep query only cites Rep's document
    q_rep = client.post("/api/v1/knowledge/query", json={"question": "What is the SLA policy?"}, headers=rep_headers).json()
    assert all(s["document_id"] != doc_admin.id for s in q_rep.get("sources", []))
