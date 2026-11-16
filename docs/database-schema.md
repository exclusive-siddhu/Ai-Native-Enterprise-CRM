# Database Schema & Entity Relationship Model

This document outlines the relational and vector database schema for the **AI-Native Enterprise CRM**, powered by PostgreSQL 16 and the `pgvector` extension.

---

## 1. Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
    users ||--o{ leads : "owns"
    users ||--o{ customers : "manages"
    users ||--o{ opportunities : "owns"
    users ||--o{ interactions : "logs"
    users ||--o{ followups : "assigned"
    users ||--o{ approvals : "requests/reviews"
    users ||--o{ agent_sessions : "owns"

    leads ||--o| customers : "converted_to"
    leads ||--o{ opportunities : "has"
    leads ||--o{ interactions : "participates_in"
    leads ||--o{ followups : "scheduled_for"

    customers ||--o{ opportunities : "has"
    customers ||--o{ interactions : "participates_in"
    customers ||--o{ followups : "scheduled_for"
    customers ||--o{ documents : "owns"

    documents ||--o{ document_chunks : "contains"
    
    agent_sessions ||--o{ agent_runs : "records"
    agent_runs ||--o{ tool_calls : "invokes"

    users {
        string id PK
        string email UK
        string password_hash
        string full_name
        enum role "admin, sales_manager, sales_rep"
        boolean is_active
        timestamp created_at
    }

    leads {
        string id PK
        string first_name
        string last_name
        string email UK
        string phone
        string company
        string job_title
        string industry
        enum status "new, contacted, qualified, unqualified, converted"
        float lead_score
        json score_reasons
        enum score_source "rule_based, ml_model"
        string owner_id FK
        string converted_customer_id FK
        timestamp created_at
    }

    customers {
        string id PK
        string name
        string company_name
        string domain
        string industry
        enum tier "standard, premium, enterprise"
        float mrr
        float churn_risk
        json churn_reasons
        enum churn_source "ml_model, rule_based"
        string account_owner_id FK
        timestamp created_at
    }

    opportunities {
        string id PK
        string title
        float value
        enum stage "new, qualified, proposal, negotiation, closed_won, closed_lost"
        float probability
        date expected_close_date
        string lead_id FK
        string customer_id FK
        string owner_id FK
        timestamp created_at
    }

    interactions {
        string id PK
        string lead_id FK
        string customer_id FK
        string user_id FK
        enum channel "email, call, meeting, note"
        enum direction "inbound, outbound, internal"
        string subject
        text content
        text summary
        json action_items
        enum source_type "llm, rule_based"
        timestamp created_at
    }

    followups {
        string id PK
        string title
        text description
        string lead_id FK
        string customer_id FK
        string assigned_to_id FK
        date due_date
        enum status "pending, completed, cancelled"
        timestamp completed_at
        timestamp created_at
    }

    approvals {
        string id PK
        string action_type
        json payload
        enum status "pending, approved, rejected, executed, failed"
        string requested_by_user_id FK
        string requested_by_agent
        string reviewed_by_user_id FK
        text rejection_reason
        text error_message
        timestamp executed_at
        timestamp created_at
    }

    documents {
        string id PK
        string customer_id FK
        string filename
        string content_type
        int file_size_bytes
        string file_path
        enum status "processing, indexed, failed"
        string uploaded_by FK
        timestamp created_at
    }

    document_chunks {
        string id PK
        string document_id FK
        int chunk_index
        text text_content
        vector_768 embedding
        json metadata_info
        timestamp created_at
    }

    agent_sessions {
        string id PK
        string user_id FK
        string title
        timestamp created_at
    }

    agent_runs {
        string id PK
        string session_id FK
        string user_id FK
        string agent_name
        enum status "running, completed, failed, awaiting_approval"
        text prompt
        text response
        string proposed_approval_id FK
        timestamp created_at
    }
```

---

## 2. Table Specifications & Indexes

### 2.1 `users`
- Stores authentication credentials and Role-Based Access Control (RBAC) tiers.
- **Indexes**:
  - `idx_users_email` (UNIQUE): Fast credential lookup during JWT generation.
  - `idx_users_role`: Facilitates manager/admin authorization checks.

### 2.2 `leads`
- Contains prospective leads with dual scoring provenance.
- **Indexes**:
  - `idx_leads_email` (UNIQUE): Prevents duplicate lead ingestion.
  - `idx_leads_status`: Accelerates pipeline filtering (new, qualified, converted).
  - `idx_leads_owner_id`: Scopes sales reps to their assigned leads.

### 2.3 `customers`
- Core account entity tracking ARR/MRR and machine learning churn risks.
- **Indexes**:
  - `idx_customers_domain`: Enables automatic domain-to-account interaction matching.
  - `idx_customers_tier`: Groups accounts by contract SLA (standard, premium, enterprise).
  - `idx_customers_churn_risk`: Sorts accounts by churn probability for proactive outreach.

### 2.4 `opportunities`
- Sales deal tracker backing the interactive Kanban board.
- **Indexes**:
  - `idx_opps_stage`: Aggregates stage totals for real-time pipeline funnel charts.
  - `idx_opps_owner_id`: Powers personal rep quota and performance metrics.

### 2.5 `interactions`
- Unified interaction repository for calls, emails, and meetings, enriched with LLM summarization.
- **Indexes**:
  - `idx_interactions_lead_id` & `idx_interactions_cust_id`: Chronological activity timeline retrieval.
  - `idx_interactions_created_at`: Windowed churn feature extraction (e.g. days since last contact).

### 2.6 `approvals`
- **Core Security Table**: Human-in-the-loop gate for all agent actions.
- **Indexes**:
  - `idx_approvals_status`: High-throughput lookup for manager pending badges.
  - `idx_approvals_requested_by`: Audits agent origin and initiator identity.

### 2.7 `documents` and `document_chunks`
- Vector knowledge base.
- **Vector Column**: `embedding vector(768)`
- **Vector Index**:
  ```sql
  CREATE INDEX IF NOT EXISTS idx_chunks_embedding 
  ON document_chunks 
  USING ivfflat (embedding vector_cosine_ops) 
  WITH (lists = 100);
  ```
  Provides sub-millisecond approximate nearest neighbor (ANN) cosine similarity search across knowledge chunks.
