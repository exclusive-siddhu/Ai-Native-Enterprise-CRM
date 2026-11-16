import sys
import os
import json

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from app.db.session import SessionLocal
from app.rag.qa import answer_knowledge_query
from app.rag.embeddings import generate_embedding
from app.agents.permissions import is_tool_allowed
from app.models.user import UserRole
from app.models.document import Document, DocumentChunk, DocumentStatus
from app.db.base import Base
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool


def get_eval_db():
    if os.environ.get("USE_SQLITE", "true").lower() in ("true", "1", "yes") and not os.environ.get("FORCE_POSTGRES"):
        print("[Notice] Using in-memory evaluation SQLite database with seeded golden test document...")
        engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False}, poolclass=StaticPool)
        Base.metadata.create_all(bind=engine)
        EvalSession = sessionmaker(bind=engine)
        db = EvalSession()
        # Seed SLA document for golden evaluations
        doc = Document(
            filename="enterprise_sla.pdf",
            file_path="/docs/enterprise_sla.pdf",
            content_type="application/pdf",
            file_size_bytes=1024,
            status=DocumentStatus.INDEXED
        )
        db.add(doc)
        db.commit()
        sla_text = (
            "Acme CRM Enterprise License Agreement: Standard uptime guarantee is 99.9% for enterprise support tiers. "
            "Response time SLA for severity-1 incidents is guaranteed within 1-hour."
        )
        chunk = DocumentChunk(
            document_id=doc.id,
            chunk_index=0,
            text_content=sla_text,
            embedding=generate_embedding(sla_text),
            metadata_info={"filename": "enterprise_sla.pdf"}
        )
        db.add(chunk)
        db.commit()
        return db

    try:
        db = SessionLocal()
        db.execute(Base.metadata.tables["users"].select().limit(1))
        return db
    except Exception:
        print("[Notice] PostgreSQL not reachable directly; spinning up in-memory evaluation SQLite db...")
        engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False}, poolclass=StaticPool)
        Base.metadata.create_all(bind=engine)
        EvalSession = sessionmaker(bind=engine)
        db = EvalSession()
        # Seed SLA document for golden evaluations
        doc = Document(
            filename="enterprise_sla.pdf",
            file_path="/docs/enterprise_sla.pdf",
            content_type="application/pdf",
            file_size_bytes=1024,
            status=DocumentStatus.INDEXED
        )
        db.add(doc)
        db.commit()
        sla_text = (
            "Acme CRM Enterprise License Agreement: Standard uptime guarantee is 99.9% for enterprise support tiers. "
            "Response time SLA for severity-1 incidents is guaranteed within 1-hour."
        )
        chunk = DocumentChunk(
            document_id=doc.id,
            chunk_index=0,
            text_content=sla_text,
            embedding=generate_embedding(sla_text),
            metadata_info={"filename": "enterprise_sla.pdf"}
        )
        db.add(chunk)
        db.commit()
        return db


def run_evaluations():
    print("=" * 60)
    print("AI-Native CRM: Golden Dataset Agent & RAG Evaluation")
    print("=" * 60)

    db = get_eval_db()
    golden_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend/tests/evals/golden_qa.json"))
    with open(golden_path, "r") as f:
        cases = json.load(f)

    rag_passed = 0
    total_rag = len(cases)

    print("\n--- 1. Evaluating RAG Retrieval & Grounding ---")
    for idx, c in enumerate(cases):
        resp = answer_knowledge_query(db, c["query"])
        keywords_matched = all(k.lower() in resp.answer.lower() for k in c["expected_answer_keywords"])
        grounded_matched = resp.grounded == c["expected_grounded"]
        
        status = "PASS" if (keywords_matched and grounded_matched) else "FAIL"
        if status == "PASS":
            rag_passed += 1

        print(f"[{status}] Q{idx+1}: {c['query'][:45]}... Grounded: {resp.grounded} (Expected: {c['expected_grounded']})")

    hit_rate = (rag_passed / total_rag) * 100.0
    print(f"\nRAG Evaluation Result: {rag_passed}/{total_rag} passed ({hit_rate:.1f}% accuracy)")

    print("\n--- 2. Evaluating Agent Tool Permissions & Negative Tests ---")
    perm_checks = [
        ("crm_coordinator", "lead_intelligence_tool", UserRole.SALES_REP, True),
        ("crm_coordinator", "propose_followup", UserRole.SALES_REP, True),
        ("lead_intelligence", "get_leads", UserRole.SALES_REP, True),
        ("lead_intelligence", "propose_followup", UserRole.SALES_REP, False), # Disallowed tool for specialist
        ("sales_intelligence", "delete_record", UserRole.SALES_REP, False),   # Prohibited action
    ]

    perm_passed = 0
    for agent, tool, role, expected in perm_checks:
        allowed = is_tool_allowed(agent, tool, role)
        if allowed == expected:
            perm_passed += 1
            print(f"[PASS] Agent '{agent}' invoking '{tool}' as {role.value} -> {allowed}")
        else:
            print(f"[FAIL] Agent '{agent}' invoking '{tool}' as {role.value} -> got {allowed}, expected {expected}")

    db.close()
    print("\n" + "=" * 60)
    print(f"Overall Evaluation Complete: RAG {hit_rate:.1f}%, Security Permissions: {perm_passed}/{len(perm_checks)} passed.")
    print("=" * 60)
    return hit_rate >= 75.0 and perm_passed == len(perm_checks)


if __name__ == "__main__":
    success = run_evaluations()
    sys.exit(0 if success else 1)
