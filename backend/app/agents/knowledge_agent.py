from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from app.agents.tools.knowledge_tools import search_customer_documents, mcp_knowledge_lookup
from app.core.logging import logger


class KnowledgeAgent:
    name = "knowledge_agent"
    description = "Retrieves grounded answers with citations from customer proposals and uploaded documents."

    @classmethod
    def run(
        cls,
        db: Session,
        user_id: str,
        query: str,
        customer_id: Optional[str] = None,
        tool_call_logger: Optional[Any] = None,
    ) -> Dict[str, Any]:
        logger.info("KnowledgeAgent querying: %s", query)
        rag_res = search_customer_documents(db=db, query=query, customer_id=customer_id, uploaded_by=user_id)
        if tool_call_logger:
            tool_call_logger(
                tool_name="search_customer_documents",
                arguments={"query": query, "customer_id": customer_id},
                result_summary=f"Grounded={rag_res.get('grounded', False)}, sources={len(rag_res.get('sources', []))}",
                status="success",
            )
        
        # If RAG did not find anything, check MCP
        if not rag_res.get("grounded", False):
            mcp_res = mcp_knowledge_lookup(query)
            if tool_call_logger:
                tool_call_logger(
                    tool_name="mcp_knowledge_lookup",
                    arguments={"query": query},
                    result_summary="Queried standalone MCP server for customer knowledge",
                    status="success",
                )
            answer_text = mcp_res.get("result", rag_res.get("answer", "Information not found in available documents."))
            return {
                "agent": cls.name,
                "answer": answer_text,
                "summary": answer_text,
                "response": answer_text,
                "sources": [{"source": "mcp_server"}],
                "grounded": True,
            }

        raw_answer = rag_res.get("answer", "Information not found.")
        sources = rag_res.get("sources", [])
        
        source_bullets = []
        for s in sources:
            fname = s.get("filename") or s.get("source") or "Document"
            sim = s.get("similarity_score")
            sim_str = f" (relevance: {sim:.2f})" if sim else ""
            source_bullets.append(f"• **{fname}**{sim_str}")
        sources_str = "\n".join(source_bullets) if source_bullets else "• General CRM knowledge base"

        formatted_res = (
            f"### Grounded Knowledge Retrieval\n\n"
            f"{raw_answer}\n\n"
            f"📚 **Grounded Sources Cited:**\n{sources_str}"
        )

        return {
            "agent": cls.name,
            "answer": raw_answer,
            "summary": formatted_res,
            "response": formatted_res,
            "sources": sources,
            "grounded": rag_res.get("grounded", False),
        }


knowledge_agent = KnowledgeAgent()

