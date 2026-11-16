# Project Requirements & Functional Specifications

**Project**: AI-Native Customer Relationship Management System (AI CRM)  
**Candidate**: Siddharth K.U  
**Department**: AI & Software Development  
**Internship Duration**: 20 Working Days (~4 hours/day)  
**Status**: Approved Specification  

---

## 1. Project Overview & Vision

Modern sales operations are hindered by administrative overhead: sales representatives spend hours manually transcribing meeting notes, estimating lead priorities, identifying stalled deals, and scheduling routine follow-ups.

The **AI-Native CRM** is an intelligent customer engagement and sales intelligence platform. Rather than bolting a basic chatbot onto a legacy CRM database, this platform embeds autonomous, controlled AI agents directly into CRM workflows. 

### Core Tenet: "CRM First, AI Second"
- **Operational Independence**: All core CRM capabilities (leads, customer records, pipeline opportunities, interactions, follow-ups) function autonomously without any AI dependencies.
- **Controlled Tool Execution**: AI agents never execute raw SQL or mutate database state directly. Agents call controlled tools that route through the application service layer.
- **Human Approval Gate**: AI agents may analyze, summarize, and recommend, but cannot unilaterally alter customer status, trigger communications, or schedule follow-ups without an authorized user's approval.
- **Data Provenance**: Every AI output is explicitly labeled with its originating source type (`rule_based`, `statistical`, `ml_model`, or `llm`).

---

## 2. User Personas & Role-Based Access Control (RBAC)

| Role | Description | Permissions |
|---|---|---|
| **Admin** | System administrator | Full read/write access to all entities, user management, audit logs, AI agent runs, and approval overrides. |
| **Sales Manager** | Team leader & sales director | Team-wide visibility over all leads, customers, and opportunities; authorized to **approve or reject AI proposals**; view advanced churn and sales analytics. |
| **Sales Representative** | Individual account executive | Manages assigned leads and customer accounts; logs interactions and follow-ups; can execute AI agent tasks and view AI suggestions; **cannot approve proposals**. |

---

## 3. Functional Requirements (Modules 1–9)

### Module 1 – Authentication and Dashboard
- **Authentication**: Secure email/password login using JWT issued via `httpOnly` secure cookies.
- **Role Guarding**: Backend route dependencies (`require_role`) preventing unauthorized access.
- **Dashboard KPIs**:
  - Total active leads and distribution across statuses.
  - Total customer accounts.
  - Active sales opportunities and total pipeline value.
  - Conversion rate (Leads converted to Customers).
  - Count of pending follow-ups and overdue tasks.
  - High-priority lead highlights.
  - Real-time recent activity feed (`activity_logs`).
  - AI Activity Status widget (active agent runs, pending approvals).

### Module 2 – Lead Management
- **Lead Lifecycle**: Status transitions from `new` $\rightarrow$ `contacted` $\rightarrow$ `qualified` $\rightarrow$ `unqualified` $\rightarrow$ `converted`.
- **Contact & Company Profiles**: First/last name, email, phone, company, industry sector, company size, and source channel (e.g. Website, Referral, Cold Outreach).
- **Ownership & Assignments**: Assignment of leads to sales representatives with row-level filtering.
- **Activity & Timeline Tracking**: Full audit history of status changes and touches.
- **Filtering & Search**: Dynamic filtering by status, priority, owner, and search query.

### Module 3 – Customer Management
- **Customer 360 Records**: Detailed profiles for active accounts converted from leads or created directly.
- **Lead Conversion**: Seamless one-click conversion of qualified leads into customer records and linked opportunities.
- **Account Health & Status**: Status tracking (`active`, `at_risk`, `churned`, `inactive`).
- **Interaction History**: Chronological timeline of all meetings, calls, and notes.
- **Document Association**: Customer-linked contracts, proposals, and briefs for RAG queries.

### Module 4 – Sales Pipeline Management
- **Interactive Kanban Board**: Visual drag-and-drop opportunity pipeline with stages:
  1. `Discovery`
  2. `Proposal`
  3. `Negotiation`
  4. `Closed Won`
  5. `Closed Lost`
- **Opportunity Data**: Value ($), expected close date, probability, assigned owner, associated customer or lead.
- **Delayed Opportunity Detection**: Automatic flagging of open opportunities whose `expected_close_date` has passed.
- **Pipeline Summaries**: Aggregate deal volume and expected revenue calculated per stage.

### Module 5 – Customer Interaction Management
- **Interaction Logging**: Multi-modal logging for phone calls, virtual meetings, emails, and internal notes.
- **AI-Powered Summarization**: Dedicated endpoint (`POST /interactions/{id}/summarize`) utilizing Gemini to generate executive summaries and extract structured action items.
- **Source Labeling**: Summaries tagged with `summary_source: "llm"`.
- **Follow-up Suggestions**: Action items converted to suggested follow-up tasks.

### Module 6 – AI Lead Scoring and Prioritization
- **Dual-Model Scoring Architecture**:
  1. **Rule-Based Baseline**: Transparent scoring based on deterministic rules (e.g., corporate email domain, high-priority industry, engagement recency, interaction frequency).
  2. **Trained ML Classifier**: Logistic Regression / Random Forest trained on synthetic historical conversion records.
- **Classification Buckets**: Leads classified into **Hot** ($\ge 75$), **Warm** ($40-74$), and **Cold** ($< 40$).
- **Explainability**: Factor breakdown showing positive and negative contributors to the score.
- **Origin Transparency**: Stored in `score_source` column (`rule_based` vs `ml_model`) and rendered via UI badges.

### Module 7 – AI Customer and Sales Intelligence
- **Predictive Churn Risk**: Random Forest classification model calculating churn probability ($0.0 - 1.0$) for active customers.
- **SHAP Explainability**: SHAP TreeExplainer integration computing feature importance per customer (e.g. days since last contact, unresolved tickets, overdue follow-ups) rendered via interactive horizontal bar charts.
- **Customer Segmentation**: Unsupervised KMeans clustering grouping customers into behavioral cohorts.
- **Sales Analytics**: Win rate percentage, average deal cycle time (days), and average opportunity deal size.
- **Synthetic Data Disclaimer**: Clear UI and documentation badges explaining synthetic training provenance.

### Module 8 – Customer Knowledge Assistant (RAG)
- **Document Ingestion**: Multi-tenant document upload supporting PDF (`application/pdf`) and plain text (`text/plain`) up to 10 MB.
- **Processing & Chunking**: Recursive character chunking (~500 tokens with 50-token overlap).
- **Vector Storage**: Stored in PostgreSQL using `pgvector` with 768-dimensional embeddings generated via `gemini-embedding-001`.
- **Grounded Q&A**: Gemini-powered retrieval answering queries strictly from retrieved chunks with exact citations (`file_name`, `chunk_index`).
- **Prompt Injection & Safety Defenses**:
  - Retrieved text treated strictly as untrusted data within `<context_document>` delimiters.
  - Refusal to execute instructions found in uploaded text.
  - Fallback: *"Information not found in available documents"* returned when confidence threshold is unmet.

### Module 9 – Agent Workflow and Approval Management
- **Agent Operations UI**: Centralized interface displaying registered agents (`crm_coordinator`, `lead_intelligence`, `customer_intelligence`, `sales_intelligence`, `knowledge_agent`).
- **Execution & Observability**: Real-time task submission, execution state, tool-call timeline, and execution duration.
- **Human Approval Center**:
  - Any agent write proposal creates a row in `approvals` with status `pending`.
  - Authorized managers review proposed action type, parameters, and diff.
  - Actions execute through an idempotent, row-locked state machine upon approval.
- **Audit Trails**: Full logging of system, agent, and user activities in `activity_logs`.

---

## 4. Non-Functional Requirements

1. **Security & Data Privacy**:
   - No real customer PII sent to external LLMs; 100% synthetic Faker dataset used during development and demonstration.
   - JWT tokens stored in `httpOnly`, `SameSite=Lax` cookies to prevent XSS credential theft.
   - Passwords hashed using `bcrypt`.
2. **Determinism & Testing**:
   - `MOCK_LLM=true` environment toggle allows running entire backend and agent test suites without network access, API keys, or LLM token usage.
3. **Observability**:
   - Single-container Arize Phoenix instance capturing all OpenInference/OTel traces, LLM latencies, prompt tokens, and tool invocations.
4. **Reliability & Portability**:
   - Complete application stack (`db`, `backend`, `frontend`, `mcp_server`, `phoenix`) containerized via Docker Compose with health checks and automated schema migrations.
