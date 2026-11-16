# REST API Specification & Endpoint Reference

The backend exposes a secure, high-performance RESTful API built on **FastAPI**. All data payloads conform to Pydantic v2 validation models.

---

## 1. Authentication & Security Headers

All protected endpoints require either:
1. **HttpOnly Cookie**: `access_token` (automatically sent by browsers via `credentials: "include"`).
2. **Bearer Authorization Header**: `Authorization: Bearer <jwt_token>`.
3. **MCP Scoped Token**: `X-Service-Token: <mcp_secret_token>` (for read-only external tool clients).

### Role Hierarchy (RBAC)
- `admin`: Complete system access, user management, and approval execution.
- `sales_manager`: Full CRM record visibility, pipeline analytics, and approval execution.
- `sales_rep`: Scoped visibility (access to assigned leads/deals), can submit tasks and view pending approvals, but **forbidden** from executing approvals.

---

## 2. API Routes Summary

### 2.1 Authentication (`/api/v1/auth`)
- `POST /api/v1/auth/login`: Authenticates user; sets HttpOnly cookie and returns JWT + User payload.
- `POST /api/v1/auth/logout`: Clears the session cookie.
- `GET /api/v1/auth/me`: Returns current authenticated user and role.

### 2.2 Dashboard & Metrics (`/api/v1/dashboard`)
- `GET /api/v1/dashboard/metrics`: Returns aggregated KPIs (leads, qualified, MRR, pipeline value, pending approvals, churn accounts) with `source_type: "statistical"`.
- `GET /api/v1/dashboard/activities`: Returns recent audit logs.

### 2.3 Leads Intelligence (`/api/v1/leads`)
- `GET /api/v1/leads`: List leads with status/search filtering (tenancy-scoped for reps).
- `POST /api/v1/leads`: Create a new lead; automatically scores lead on ingestion.
- `GET /api/v1/leads/{id}`: Retrieve lead details with scoring reasons and provenance.
- `PUT /api/v1/leads/{id}`: Update lead properties.
- `POST /api/v1/leads/{id}/score`: Recomputes lead propensity score (Rule or ML).
- `POST /api/v1/leads/{id}/convert`: Converts a qualified lead into an active Customer.

### 2.4 Customer Accounts (`/api/v1/customers`)
- `GET /api/v1/customers`: List customer accounts with tier, MRR, and churn risks.
- `POST /api/v1/customers`: Create customer record.
- `GET /api/v1/customers/{id}`: Retrieve customer profile, timeline, and documents.
- `POST /api/v1/customers/{id}/churn`: Recomputes ML churn probability and SHAP attribution.

### 2.5 Pipeline Kanban (`/api/v1/opportunities`)
- `GET /api/v1/opportunities`: List sales deals.
- `POST /api/v1/opportunities`: Create opportunity.
- `PATCH /api/v1/opportunities/{id}`: Move opportunity between stages (`new`, `qualified`, `proposal`, `negotiation`, `closed_won`, `closed_lost`).

### 2.6 Interactions & AI Summaries (`/api/v1/interactions`)
- `GET /api/v1/interactions`: List customer interactions (calls, emails, meetings).
- `POST /api/v1/interactions`: Log new interaction transcript/notes.
- `POST /api/v1/interactions/{id}/summarize`: Invokes Gemini LLM with structured output schema; returns summary, action items, and suggested follow-ups (`source_type: "llm"`).

### 2.7 Follow-up Tasks (`/api/v1/followups`)
- `GET /api/v1/followups`: List follow-ups with status filtering.
- `POST /api/v1/followups`: Create task.
- `PATCH /api/v1/followups/{id}`: Update status (`pending`, `completed`, `cancelled`).

### 2.8 Predictive Analytics & SHAP (`/api/v1/analytics`)
- `GET /api/v1/analytics/pipeline`: Returns count and total deal value per pipeline stage.
- `GET /api/v1/analytics/churn/explain/{customer_id}`: Returns TreeExplainer SHAP force values, top risk drivers, and baseline comparison (`source_type: "ml_model"`).

### 2.9 Grounded Knowledge Base RAG (`/api/v1/knowledge`)
- `POST /api/v1/knowledge/upload`: Uploads PDF or TXT file (<= 10MB); parses, chunks, and generates 768-dim embeddings in pgvector.
- `GET /api/v1/knowledge/documents`: List indexed documents.
- `POST /api/v1/knowledge/query`: Executes cosine similarity retrieval, binds context inside XML delimiter tags, defends against prompt injection, and produces citation-backed answers (`source_type: "llm"`).

### 2.10 Agent Operations & Chat (`/api/v1/agents`)
- `POST /api/v1/agents/chat`: Executes Google ADK Coordinator agent; invokes tools, records telemetry, and queues proposed write actions into approvals table.
- `GET /api/v1/agents/runs`: Lists agent execution history, latencies, and tool call traces.
- `GET /api/v1/agents/runs/{id}`: Inspect detailed arguments and return payloads for a specific run.

### 2.11 Human-in-the-Loop Approvals (`/api/v1/approvals`)
- `GET /api/v1/approvals`: List pending, approved, or rejected action proposals.
- `GET /api/v1/approvals/pending/count`: Returns count of pending actions (used for live UI badge).
- `POST /api/v1/approvals/{id}/approve`: **Row-locked idempotent executor**. Only accessible to `sales_manager` or `admin`. Executes the underlying database mutation and records `executed_at`.
- `POST /api/v1/approvals/{id}/reject`: Rejects proposal with mandatory justification reason.
