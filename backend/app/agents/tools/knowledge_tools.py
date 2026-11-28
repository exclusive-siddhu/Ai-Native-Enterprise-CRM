from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from app.rag.qa import answer_knowledge_query


def search_customer_documents(
    db: Session,
    query: str,
    customer_id: Optional[str] = None,
    uploaded_by: Optional[str] = None,
) -> Dict[str, Any]:
    """Search customer uploaded knowledge documents using vector RAG."""
    response = answer_knowledge_query(
        db,
        query=query,
        customer_id=customer_id,
        uploaded_by=uploaded_by,
        top_k=3,
    )
    return {
        "answer": response.answer,
        "grounded": response.grounded,
        "sources": [s.model_dump() for s in response.sources],
        "source_type": response.source_type,
    }


def mcp_knowledge_lookup(query: str) -> Dict[str, Any]:
    """Query standalone external MCP server for CRM knowledge."""
    from app.mcp.client import mcp_client
    return mcp_client.search_knowledge(query)
