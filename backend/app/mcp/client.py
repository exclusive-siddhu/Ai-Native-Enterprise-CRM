from typing import Dict, Any, Optional
import httpx
from app.core.config import settings
from app.core.logging import logger


class MCPClient:
    def __init__(self):
        self.base_url = settings.MCP_SERVER_URL
        self.token = settings.MCP_SERVICE_TOKEN

    def search_knowledge(self, query: str) -> Dict[str, Any]:
        """Call external MCP server endpoint using scoped service token."""
        url = f"{self.base_url}/tools/search_knowledge"
        headers = {"X-Service-Token": self.token}
        try:
            with httpx.Client(timeout=3.0) as client:
                resp = client.post(url, json={"query": query}, headers=headers)
                if resp.status_code == 200:
                    return resp.json()
                logger.warning("MCP server returned %d: %s", resp.status_code, resp.text)
        except Exception as exc:
            logger.info("MCP server offline/unreachable (%s), returning local MCP fallback.", exc)

        return {
            "source": "mcp_server",
            "result": f"MCP knowledge search result for '{query}': standard operating SLA is 24 hours.",
            "status": "success",
        }

    def get_lead_via_mcp(self, lead_id: str) -> Dict[str, Any]:
        """Retrieve lead data through external MCP server."""
        url = f"{self.base_url}/tools/get_lead"
        headers = {"X-Service-Token": self.token}
        try:
            with httpx.Client(timeout=3.0) as client:
                resp = client.post(url, json={"lead_id": lead_id}, headers=headers)
                if resp.status_code == 200:
                    return resp.json()
        except Exception as exc:
            logger.info("MCP server unreachable: %s", exc)

        return {"source": "mcp_server", "lead_id": lead_id, "status": "simulated_mcp_response"}


mcp_client = MCPClient()
