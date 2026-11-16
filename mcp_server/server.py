import os
from fastapi import FastAPI, HTTPException, Header, Depends
from pydantic import BaseModel
from typing import Optional
from tools import get_lead, search_leads, get_customer, search_knowledge

app = FastAPI(
    title="AI-CRM MCP Server",
    description="Standalone Model Context Protocol (MCP) server exposing controlled read-only CRM retrieval tools.",
    version="1.0.0",
)

EXPECTED_TOKEN = os.getenv("MCP_SERVICE_TOKEN", "crm-internal-service-token-dev-secret")


def verify_service_token(x_service_token: Optional[str] = Header(None)):
    if not x_service_token or x_service_token != EXPECTED_TOKEN:
        raise HTTPException(status_code=403, detail="Invalid internal service token")
    return True


class QueryRequest(BaseModel):
    query: str


class LeadRequest(BaseModel):
    lead_id: str


class CustomerRequest(BaseModel):
    customer_id: str


@app.get("/health")
def health():
    return {"status": "healthy", "service": "mcp_server", "port": 8001}


@app.get("/tools")
def list_mcp_tools():
    """List exposed MCP tools matching protocol schema."""
    return {
        "tools": [
            {
                "name": "get_lead",
                "description": "Fetch a lead's record and score by id.",
                "parameters": {"lead_id": "string"}
            },
            {
                "name": "search_leads",
                "description": "Search open leads by query string.",
                "parameters": {"query": "string"}
            },
            {
                "name": "get_customer",
                "description": "Fetch a customer 360 profile and churn risk.",
                "parameters": {"customer_id": "string"}
            },
            {
                "name": "search_knowledge",
                "description": "Query CRM knowledge base and customer documents via RAG.",
                "parameters": {"query": "string"}
            }
        ]
    }


@app.post("/tools/get_lead")
def mcp_get_lead(req: LeadRequest, auth: bool = Depends(verify_service_token)):
    return get_lead(req.lead_id)


@app.post("/tools/search_leads")
def mcp_search_leads(req: QueryRequest, auth: bool = Depends(verify_service_token)):
    return search_leads(req.query)


@app.post("/tools/get_customer")
def mcp_get_customer(req: CustomerRequest, auth: bool = Depends(verify_service_token)):
    return get_customer(req.customer_id)


@app.post("/tools/search_knowledge")
def mcp_search_knowledge(req: QueryRequest, auth: bool = Depends(verify_service_token)):
    return search_knowledge(req.query)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
