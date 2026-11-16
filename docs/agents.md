# Agent Architecture & Human-in-the-Loop Gate

This document details the multi-agent system implemented using **Google Agent Development Kit (ADK)** and the **Gemini 2.5** model family.

---

## 1. Architectural Philosophy: The Three Immutable Rules

1. **CRM First, AI Second**:
   The CRM core operates independently as a fully capable, enterprise-grade system. AI agents are an enhancement layer, not an operational dependency.
2. **Zero Direct Database Mutation by Agents**:
   Agents NEVER execute SQL queries or directly touch the persistence layer. Agents interact exclusively via controlled, typed tool functions.
3. **The Human Approval Gate**:
   All write actions proposed by agents (e.g. creating follow-up commitments, transitioning deal stages, or sending customer emails) are written to the `approvals` table with status `pending`. Execution is strictly blocked until an authorized human manager approves the action.

---

## 2. Multi-Agent Hierarchy (ADK)

```
                       ┌──────────────────────┐
                       │   crm_coordinator    │ (Root ADK Agent)
                       └──────────┬───────────┘
                                  │
         ┌────────────────────────┼────────────────────────┬────────────────────────┐
         │                        │                        │                        │
┌────────▼────────────┐  ┌────────▼────────────┐  ┌────────▼────────────┐  ┌────────▼────────────┐
│  lead_intelligence  │  │customer_intelligence│  │ sales_intelligence  │  │   knowledge_agent   │
│    (Specialist)     │  │    (Specialist)     │  │    (Specialist)     │  │     (Grounded)      │
└─────────────────────┘  └─────────────────────┘  └─────────────────────┘  └─────────────────────┘
```

### 2.1 Coordination Strategy: AgentTool Wrapping
In Google ADK, naive sub-agent delegation (`sub_agents`) triggers an irreversible control transfer where the child agent takes over dialogue without returning context to the parent.
To enable multi-step workflows (e.g., analyzing a lead, inspecting delayed deals, and formulating a proposed follow-up), specialist agents are wrapped as callable **AgentTools** (or managed via a `SequentialAgent` pipeline). This allows `crm_coordinator` to retain context, synthesize multi-agent findings, and generate a cohesive recommendation.

### 2.2 Agent Specifications

| Agent | Responsibility | Permitted Tools | Output Schema |
|---|---|---|---|
| `crm_coordinator` | Request triage, specialist orchestration, proposal drafting | `lead_intelligence_tool`, `customer_intelligence_tool`, `sales_intelligence_tool`, `knowledge_tool`, `propose_followup`, `propose_status_change` | Natural language summary + proposed action card |
| `lead_intelligence` | Evaluates lead velocity, computes dual rule/ML scores, surfaces engagement patterns | `get_leads`, `get_lead`, `get_lead_score` | Typed lead summaries & score factors |
| `customer_intelligence` | Calculates account health, runs RandomForest churn inference, surfaces SHAP factors | `get_customers`, `get_customer`, `get_churn_risk` | Health scorecards & churn alerts |
| `sales_intelligence` | Pipeline analysis, deal stage velocities, delayed deal identification | `get_opportunities`, `get_pipeline_summary` | Pipeline reports & bottleneck metrics |
| `knowledge_agent` | Answers domain inquiries using 768-dim vector embeddings | `search_documents` | Grounded answer with source citations |

---

## 3. Tool Permissions Matrix

To prevent privilege escalation and unauthorized tool access, every tool call is validated against the caller's identity and role:

| Tool Name | Agent Owner | Rep Allowed? | Manager Allowed? | Admin Allowed? | Action Category |
|---|---|---|---|---|---|
| `get_leads` | `lead_intelligence` | Yes (scoped) | Yes (all) | Yes (all) | Read |
| `get_lead_score` | `lead_intelligence` | Yes | Yes | Yes | Read |
| `get_customers` | `customer_intelligence` | Yes (scoped) | Yes (all) | Yes (all) | Read |
| `get_churn_risk` | `customer_intelligence` | Yes | Yes | Yes | Read |
| `get_opportunities` | `sales_intelligence` | Yes (scoped) | Yes (all) | Yes (all) | Read |
| `search_documents` | `knowledge_agent` | Yes | Yes | Yes | Read |
| `propose_followup` | `crm_coordinator` | Yes (propose) | Yes (propose) | Yes (propose) | Write Proposal (Pending) |
| `propose_status_change`| `crm_coordinator` | Yes (propose) | Yes (propose) | Yes (propose) | Write Proposal (Pending) |
| `execute_approval` | *Service Layer Only* | **NO** | **YES** | **YES** | Row-locked Execution |

---

## 4. Human-in-the-Loop Approval Lifecycle

```
[Agent identifies need for action]
                │
                ▼
[Calls propose_action() tool]
                │
                ▼
[Record created in approvals: status = "pending"]
                │
                ▼
[Manager receives notification / checks Approval Center]
                │
         ┌──────┴──────┐
         ▼             ▼
     [Approve]     [Reject (with reason)]
         │             │
         │             ▼
         │      [status = "rejected"]
         ▼
[Acquires DB Row Lock (SELECT ... FOR UPDATE)]
         │
         ▼
[Validates payload against action schema]
         │
         ▼
[Executes DB mutation (e.g. creates Followup)]
         │
         ▼
[status = "approved" / "executed", executed_at = NOW()]
```

### Safety Guarantees:
- **Idempotency**: Retrying an approval on an already approved record is a no-op that prevents duplicate task creation.
- **Row Locking**: `SELECT ... FOR UPDATE` prevents race conditions if two managers review simultaneously.
- **Auditability**: Every proposal records `requested_by_user_id`, `requested_by_agent`, `reviewed_by_user_id`, and exact payload diffs.
