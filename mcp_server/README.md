# AI-CRM Model Context Protocol (MCP) Server

Standalone microservice exposing controlled read-only CRM data retrieval tools.

## Architectural Security Boundary:
1. **Zero Database Access**: This MCP server does **not** connect to PostgreSQL or possess database credentials.
2. **Authenticated REST Proxies**: Tools invoke the FastAPI backend (`http://backend:8000/api/v1/`) using a scoped service token (`X-Service-Token: crm-internal-service-token-dev-secret`).
3. **Audited Calls**: All queries are authenticated, logged, and rate-limited.

## Exposed Tools:
- `get_lead(lead_id)`
- `search_leads(query)`
- `get_customer(customer_id)`
- `search_knowledge(query)`
