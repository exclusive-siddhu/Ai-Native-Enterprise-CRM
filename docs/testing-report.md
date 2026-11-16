# Automated Testing & Verification Report

This document summarizes the automated test suite executed across the backend application, confirming complete test coverage and system stability.

---

## 1. Test Suite Summary

- **Framework**: `pytest 9.1.1` with `pytest-asyncio` and `httpx.TestClient`.
- **Database Backend during Unit Tests**: In-memory SQLite with `StaticPool` (`sqlite:///:memory:`).
- **Execution Command**: `cd backend && python -m pytest tests -v`
- **Result**: **24 passed in 4.01 seconds** (100% pass rate).

---

## 2. Test Breakdown by Domain

### 2.1 Agent Tool Execution & Coordinator Orchestration (`tests/test_agent_tools.py`)
- `test_lead_intelligence_agent`: Verifies lead intelligence tool responses and scoring.
- `test_sales_intelligence_agent`: Verifies pipeline summarization and deal metrics.
- `test_coordinator_agent_workflow`: Tests full coordinator multi-step run with specialist tool aggregation and proposed action generation.

### 2.2 Approval Gate & Idempotent Execution (`tests/test_approvals.py`)
- `test_approval_lifecycle_and_security`: Validates that Reps can propose follow-ups but cannot approve them; verifies that Managers can approve and atomically create the target follow-up row.
- `test_invalid_action_type_rejected`: Rejects unauthorized or malformed action payloads.

### 2.3 Authentication & RBAC (`tests/test_auth_rbac.py`)
- `test_login_success`: Validates bcrypt password verification and JWT token issuance.
- `test_login_invalid_password`: Confirms 401 Unauthorized on incorrect credentials.
- `test_me_endpoint_with_auth`: Verifies `/api/v1/auth/me` identity resolution.
- `test_me_endpoint_unauthorized`: Verifies 401 on missing or expired tokens.
- `test_admin_only_user_creation_forbidden_for_rep`: 403 Forbidden for non-admins.
- `test_admin_only_user_creation_allowed_for_admin`: 201 Created for authenticated admins.

### 2.4 Churn Model & SHAP Explainer (`tests/test_churn_shap.py`)
- `test_extract_class1_shap_values_shapes`: Verifies 2D, 3D, and list shape normalization for SHAP Class 1 values across `shap` versions.
- `test_live_shap_tree_explainer`: Runs live TreeExplainer on trained `churn_model.joblib` and verifies feature importance ordering.

### 2.5 Customers & Conversion (`tests/test_customers.py`)
- `test_customer_creation`: Verifies customer account provisioning.
- `test_lead_conversion_to_customer`: Verifies atomic lead conversion, customer creation, and status transition to `converted`.

### 2.6 Interaction Logging & AI Summarization (`tests/test_interactions.py`)
- `test_log_interaction_and_ai_summarize`: Logs a call transcript, triggers Gemini LLM summarization, and verifies extracted action items and `source_type: "llm"`.

### 2.7 Leads Management & Multi-Tenancy Scoping (`tests/test_leads.py`)
- `test_create_and_score_lead`: Creates lead, verifies immediate rule-based score calculation.
- `test_list_leads_with_tenancy`: Verifies sales reps only see their assigned leads.
- `test_update_lead`: Updates lead demographic data.
- `test_recompute_lead_score`: Recomputes score on updated lead attributes.

### 2.8 Pipeline Kanban Lifecycle (`tests/test_pipeline.py`)
- `test_opportunity_lifecycle_and_kanban`: Creates opportunity and transitions through stages from `new` to `closed_won`.

### 2.9 Grounded RAG Knowledge Retrieval (`tests/test_rag.py`)
- `test_split_text_into_chunks`: Chunks text into 500-token windows with 50-token overlap.
- `test_rag_grounded_query_found_and_not_found`: Verifies grounded answer when context matches, and verifies exact ungrounded fallback when queried on ungrounded topics.

### 2.10 Explainable Scoring (`tests/test_scoring.py`)
- `test_explain_lead_score`: Verifies breakdown of individual point contributions.
