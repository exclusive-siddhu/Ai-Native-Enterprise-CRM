import os
from typing import Dict, Any, Optional
import httpx

BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:8000/api/v1")
SERVICE_TOKEN = os.getenv("MCP_SERVICE_TOKEN", "crm-internal-service-token-dev-secret")


def call_backend_api(endpoint: str, method: str = "GET", params: Optional[Dict[str, Any]] = None, json_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """Call backend REST API using scoped internal service token."""
    headers = {"X-Service-Token": SERVICE_TOKEN}
    url = f"{BACKEND_URL.rstrip('/')}/{endpoint.lstrip('/')}"
    try:
        with httpx.Client(timeout=5.0) as client:
            if method.upper() == "GET":
                resp = client.get(url, params=params, headers=headers)
            else:
                resp = client.post(url, json=json_data, headers=headers)
            if resp.status_code in [200, 201]:
                return {"status": "success", "data": resp.json()}
            return {"status": "error", "code": resp.status_code, "detail": resp.text}
    except Exception as exc:
        return {"status": "error", "detail": str(exc)}


def get_lead(lead_id: str) -> Dict[str, Any]:
    """Retrieve lead profile through backend REST."""
    return call_backend_api(f"leads/{lead_id}")


def search_leads(query: str) -> Dict[str, Any]:
    """Search leads by keyword via backend REST."""
    return call_backend_api("leads", params={"query": query})


def get_customer(customer_id: str) -> Dict[str, Any]:
    """Retrieve customer details via backend REST."""
    return call_backend_api(f"customers/{customer_id}")


def search_knowledge(query: str) -> Dict[str, Any]:
    """Perform RAG document search via backend REST."""
    return call_backend_api("knowledge/query", method="POST", json_data={"query": query, "top_k": 3})
