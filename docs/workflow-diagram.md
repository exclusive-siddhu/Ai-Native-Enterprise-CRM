# Workflow Diagrams & Process Specifications

**Project**: AI-Native Customer Relationship Management System (AI CRM)  
**Candidate**: Siddharth K.U  
**Status**: Approved Specification  

---

## 1. End-to-End Autonomous 7-Step Workflow

This workflow represents the core demonstration scenario required by the internship project brief: an AI assistant orchestrating multiple specialist agents and submitting action proposals to human oversight.

```mermaid
sequenceDiagram
    autonumber
    actor Rep as Sales Representative
    participant UI as Next.js Dashboard
    participant API as FastAPI Backend (/api/v1)
    participant Runner as ADK Agent Runner
    participant Coord as CRM Coordinator Agent
    participant LeadAgent as Lead Intelligence Agent (AgentTool)
    participant SalesAgent as Sales Intelligence Agent (AgentTool)
    participant Service as CRM Service Layer
    participant DB as PostgreSQL Database
    actor Manager as Sales Manager

    Rep->>UI: "Find top-priority leads needing follow-up and schedule calls"
    UI->>API: POST /agents/run { prompt: "..." }
    API->>Runner: Init agent session (inject user_id, role)
    Runner->>Coord: Forward user prompt
    
    %% Step 2: Retrieve and analyze leads
    Coord->>LeadAgent: Call Tool: analyze_leads(priority='hot')
    LeadAgent->>Service: get_leads(owner_id=user_id, min_score=75)
    Service->>DB: SELECT * FROM leads WHERE owner_id=... AND score >= 75
    DB-->>Service: Return 3 qualified leads
    Service-->>LeadAgent: Return lead records
    LeadAgent-->>Coord: Summarize top 3 leads with scoring rationales

    %% Step 3: Recommend follow-up activities
    Coord->>SalesAgent: Call Tool: draft_followups(leads=[...])
    SalesAgent-->>Coord: Return proposed follow-up schedule and agendas

    %% Step 4: Submit proposed action for human approval
    Coord->>Service: Call Tool: propose_action(type='create_followup', payload={...})
    Service->>DB: INSERT INTO approvals (status='pending', requested_by_agent='crm_coordinator', requested_by_user_id=...)
    DB-->>Service: Created Approval Record (#108)
    Service-->>Coord: Proposal stored (#108)
    
    Coord-->>Runner: Final response: "Found 3 hot leads. Submitted proposed follow-up #108 for approval."
    Runner-->>API: Return response payload + trace_id
    API-->>UI: Display assistant response with pending approval banner

    %% Step 5 & 6: Human review & approval
    Note over Manager,UI: Manager opens Approvals Center (/approvals)
    Manager->>UI: Review proposed payload & click "Approve"
    UI->>API: POST /approvals/108/approve
    
    %% Step 7: Safe Execution
    API->>Service: execute_approval(108)
    Service->>DB: SELECT * FROM approvals WHERE id=108 FOR UPDATE
    Service->>Service: Validate payload schema & re-check manager role
    Service->>DB: INSERT INTO followups (...)
    Service->>DB: UPDATE approvals SET status='executed', reviewed_by=manager_id
    Service->>DB: INSERT INTO activity_logs (action='executed_agent_proposal', ...)
    DB-->>Service: Committed transaction
    Service-->>API: Success response
    API-->>UI: Confirmation toast: "Follow-up successfully scheduled"
```

---

## 2. Safe Approval State Machine

```mermaid
stateDiagram-v2
    [*] --> pending: Agent Tool creates proposal<br/>(records requested_by_agent & user_id)
    
    pending --> approved: Manager/Admin triggers /approve
    pending --> rejected: Manager/Admin triggers /reject
    
    approved --> executing: Row locked with FOR UPDATE<br/>Payload validated against Pydantic schema
    
    executing --> executed: Target service creates/updates CRM entity<br/>Logged in activity_logs
    executing --> failed: Validation error or DB constraint violation
    
    rejected --> [*]: Rejection reason recorded
    executed --> [*]: Entity created in CRM
    failed --> [*]: Error logged for administrator review
```

---

## 3. Lead-to-Customer Conversion Workflow

```mermaid
flowchart TD
    Start["Lead in 'Qualified' Stage"] --> Review["Sales Rep Reviews Lead Details"]
    Review --> ClickConvert["Click 'Convert to Customer'"]
    
    subgraph Atomic_Transaction["Atomic Database Transaction"]
        CreateCust["1. Create new Customer record with Lead profile data"]
        UpdateLead["2. Update Lead status to 'converted' & set converted_customer_id"]
        CreateOpp["3. Optionally create associated Opportunity in 'Discovery' stage"]
        LogActivity["4. Append event to activity_logs"]
    end
    
    ClickConvert --> Atomic_Transaction
    Atomic_Transaction --> Success["Redirect to Customer 360 View"]
```

---

## 4. Customer Knowledge (RAG) Document Ingestion & Query Workflow

```mermaid
flowchart TD
    subgraph Ingestion["1. Document Ingestion Pipeline"]
        Upload["Upload Document (PDF / TXT <= 10MB)"] --> Validate["Validate MIME type & size"]
        Validate --> Extract["Extract plain text via PyPDF / text loader"]
        Extract --> Chunk["Chunk text (~500 tokens, 50-token overlap)"]
        Chunk --> Embed["Generate Embeddings via gemini-embedding-001 (768-dim)"]
        Embed --> Store["Insert chunks into document_chunks table with pgvector"]
    end

    subgraph Retrieval["2. Query & Generation Pipeline"]
        UserQuery["User asks knowledge question"] --> QueryEmbed["Generate query embedding (768-dim)"]
        QueryEmbed --> VectorSearch["Cosine similarity search (HNSW index) in pgvector"]
        VectorSearch --> FilterTopK["Retrieve Top-K relevant chunks (score >= threshold)"]
        FilterTopK --> FormatPrompt["Construct Grounded Prompt with <context_document> blocks"]
        FormatPrompt --> GeminiCall["Gemini 2.5 Flash inference with strict grounding instructions"]
        GeminiCall --> GroundedAnswer["Answer with file citations & chunk references"]
        GeminiCall --> Fallback["'Information not found in available documents' if no match"]
    end
```

---

## 5. Machine Learning Lifecycle Workflow (Lead Scoring & Churn)

```mermaid
flowchart LR
    subgraph Synthetic_Data["1. Data Generation"]
        FakerGen["Faker Synthetic Generator"] --> PlantNoise["Inject 15% Noise & Imbalance"]
        PlantNoise --> Split["Stratified 80/20 Train/Test Split"]
    end

    subgraph Training["2. Model Training"]
        Split --> FeatEng["Feature Engineering & One-Hot Encoding"]
        FeatEng --> TrainLead["Train Logistic Regression / Random Forest (Leads)"]
        FeatEng --> TrainChurn["Train Random Forest (Churn Risk)"]
        TrainChurn --> SHAP["Fit SHAP TreeExplainer (extract Class 1)"]
    end

    subgraph Evaluation["3. Evaluation & Packaging"]
        TrainLead & TrainChurn --> Eval["Compute Precision, Recall, F1, ROC-AUC"]
        Eval --> SaveArtifacts["Save joblib models & metrics.json"]
    end

    subgraph Inference["4. Live Inference"]
        SaveArtifacts --> API_Inference["API Endpoint & Live Scoring"]
        API_Inference --> TagSource["Tag with source_type: 'ml_model'"]
    end
```
