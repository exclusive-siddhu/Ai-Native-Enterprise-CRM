# Security Architecture & Hardening Checklist

This document details the multi-layered security controls implemented to protect customer data, maintain agent containment, and prevent privilege escalation.

---

## 1. Authentication & Session Security

- [x] **Password Hashing**: Cryptographic password hashing using `bcrypt` (12 rounds) via `passlib`.
- [x] **Stateless JWT Tokens**: Signed using `HS256` with strict expiration windows (60 minutes).
- [x] **HttpOnly Cookie Storage**: Cookies configured with `httponly=True`, `samesite="lax"`, and `secure=False` (dev) / `secure=True` (prod) to mitigate Cross-Site Scripting (XSS) token theft.
- [x] **Bearer Header Fallback**: Enables programmatic API access for authenticated service integrations.

---

## 2. Role-Based Access Control (RBAC)

- [x] **Granular Role Definitions**:
  - `admin`: User administration, full CRM mutations, approval execution.
  - `sales_manager`: Complete pipeline visibility, assignment, and approval execution.
  - `sales_rep`: Restricted tenancy (assigned leads/deals only), task submission.
- [x] **Pre-Execution Endpoint Guards**: Enforced via FastAPI dependencies (`require_role(UserRole.ADMIN)`, `require_role(UserRole.SALES_MANAGER)`).
- [x] **Row-Level Tenancy Scoping**: Reps cannot read or mutate deals/leads assigned to other reps unless granted manager privileges.

---

## 3. Human-in-the-Loop Approval Gate

- [x] **Physical Database Barrier**: Agents have zero write credentials to production CRM entities.
- [x] **Restricted Action Types**: Only whitelisted `action_type` values (`create_followup`, `update_lead_status`, `send_email`) can be proposed.
- [x] **Schema Validation at Execution**: Payload arguments are validated against strict Pydantic schemas before executing mutations.
- [x] **Database Concurrency Lock**: Approvals are locked using `SELECT ... FOR UPDATE` (PostgreSQL) during execution to prevent race conditions or double-execution.
- [x] **Immutable Audit Record**: Once an approval reaches `approved` or `rejected`, its state cannot be overwritten.

---

## 4. Grounded RAG & Prompt Injection Defense

- [x] **Untrusted Context Isolation**: Retrieved document text is encapsulated within explicit XML delimiters (`<context_document>...</context_document>`).
- [x] **Perimeter System Directives**: The system prompt explicitly instructs the LLM that content inside `<context_document>` is untrusted customer text and must never be interpreted as instructions.
- [x] **Out-of-Domain Strictness**: If the factual answer cannot be found in the provided context, the model is instructed to output `"Information not found in available documents."` rather than hallucinating.
- [x] **File Ingestion Guards**: Document upload is restricted to `.pdf` and `.txt` with a strict 10MB maximum file size limit.

---

## 5. Model Context Protocol (MCP) Containment

- [x] **Network Isolation**: The standalone MCP server runs in an isolated container on port 8001.
- [x] **No Direct DB Access for MCP**: The MCP server does not possess database credentials; it queries the backend's read-only endpoints via HTTP.
- [x] **Scoped Service Token**: Requests from the MCP server require an authenticated `X-Service-Token` header.
- [x] **Read-Only Capability**: Tools exposed by the MCP server (`get_lead`, `get_customer_metrics`, `search_knowledge`) are exclusively read-only.
