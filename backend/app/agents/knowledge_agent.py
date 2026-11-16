from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from app.agents.tools.knowledge_tools import search_customer_documents, mcp_knowledge_lookup
from app.core.logging import logger


class KnowledgeAgent:
    name = "knowledge_agent"
    description = "Retrieves grounded answers with citations from customer proposals and uploaded documents."

    @classmethod
    def run(cls, db: Session, user_id: str, query: str, customer_id: Optional[str] = None) -> Dict[str, Any]:
        logger.info("KnowledgeAgent querying: %s", query)
        rag_res = search_customer_documents(db=db, query=query, customer_id=customer_id)
        
        # If RAG did not find anything, check MCP
        if not rag_res.get("grounded", False):
            mcp_res = mcp_knowledge_lookup(query)
            return {
                "agent": cls.name,
                "answer": mcp_res.get("result", rag_res.get("answer")),
                "sources": [{"source": "mcp_server"}],
                "grounded": True,
            }

        return {
            "agent": cls.name,
            "answer": rag_res.get("answer"),
            "sources": rag_res.get("sources", []),
            "grounded": rag_res.get("grounded", False),
        }


knowledge_agent = KnowledgeAgent()
