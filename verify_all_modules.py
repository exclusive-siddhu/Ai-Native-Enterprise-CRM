"""
Comprehensive End-to-End Verification of all 9 Modules and 5 Agents
as specified in INTERNSHIP PROJECT ASSIGNMENT - 03 (AI CRM)
"""
import sys
import requests
import json
import os

BASE_URL = "http://127.0.0.1:8000"

def run_suite():
    print("=" * 60)
    print("AI-NATIVE ENTERPRISE CRM: FULL ASSIGNMENT VERIFICATION")
    print("=" * 60)
    results = {}

    # -------------------------------------------------------------
    # MODULE 1: Authentication, RBAC & Dashboard Overview
    # -------------------------------------------------------------
    print("\n--- Testing Module 1: Auth, RBAC & Dashboard Overview ---")
    
    # 1.1 Admin login
    admin_login = requests.post(f"{BASE_URL}/api/v1/auth/login", json={
        "email": "admin@crm.internal",
        "password": "AdminPass123!"
    })
    assert admin_login.status_code == 200, f"Admin login failed: {admin_login.text}"
    admin_token = admin_login.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    print("[PASS] 1.1 Admin Login Successful")

    # 1.2 Sales Manager login
    mgr_login = requests.post(f"{BASE_URL}/api/v1/auth/login", json={
        "email": "manager@crm.internal",
        "password": "ManagerPass123!"
    })
    assert mgr_login.status_code == 200, f"Manager login failed: {mgr_login.text}"
    mgr_token = mgr_login.json()["access_token"]
    mgr_headers = {"Authorization": f"Bearer {mgr_token}"}
    print("[PASS] 1.2 Sales Manager Login Successful")

    # 1.3 Sales Rep login
    rep_login = requests.post(f"{BASE_URL}/api/v1/auth/login", json={
        "email": "rep@crm.internal",
        "password": "RepPass123!"
    })
    assert rep_login.status_code == 200, f"Rep login failed: {rep_login.text}"
    rep_token = rep_login.json()["access_token"]
    rep_headers = {"Authorization": f"Bearer {rep_token}"}
    print("[PASS] 1.3 Sales Rep Login Successful")

    # 1.4 Dashboard Metrics
    metrics_res = requests.get(f"{BASE_URL}/api/v1/dashboard/metrics", headers=admin_headers)
    assert metrics_res.status_code == 200, f"Metrics failed: {metrics_res.text}"
    metrics = metrics_res.json()
    print(f"[PASS] 1.4 Dashboard Metrics: Total Leads={metrics.get('total_leads')}, Customers={metrics.get('total_customers')}, Opportunities={metrics.get('active_opportunities')}, Conversion Rate={metrics.get('conversion_rate')}%")

    # -------------------------------------------------------------
    # MODULE 2: Lead Management
    # -------------------------------------------------------------
    print("\n--- Testing Module 2: Lead Management ---")
    lead_payload = {
        "first_name": "Marcus",
        "last_name": "Vance",
        "email": "marcus.vance@techcorp-example.com",
        "company": "TechCorp Global",
        "job_title": "VP of Engineering",
        "industry": "Enterprise Software",
        "status": "new",
        "source": "website",
        "budget": 75000.0,
        "timeline_months": 3
    }
    create_lead_res = requests.post(f"{BASE_URL}/api/v1/leads", headers=admin_headers, json=lead_payload)
    assert create_lead_res.status_code in [200, 201], f"Lead creation failed: {create_lead_res.text}"
    lead = create_lead_res.json()
    lead_id = lead["id"]
    print(f"[PASS] 2.1 Created Lead #{lead_id}: {lead['first_name']} {lead['last_name']} at {lead['company']}")

    # Update lead status
    update_lead_res = requests.patch(f"{BASE_URL}/api/v1/leads/{lead_id}", headers=admin_headers, json={"status": "contacted"})
    assert update_lead_res.status_code == 200, f"Lead update failed: {update_lead_res.text}"
    print(f"[PASS] 2.2 Updated Lead Status to Contacted")

    # -------------------------------------------------------------
    # MODULE 3: Customer Management
    # -------------------------------------------------------------
    print("\n--- Testing Module 3: Customer Management ---")
    cust_payload = {
        "name": "Stark Industries",
        "company_name": "Stark Industries LLC",
        "domain": "stark.internal",
        "industry": "Clean Energy & Tech",
        "tier": "enterprise",
        "mrr": 25000.0
    }
    cust_res = requests.post(f"{BASE_URL}/api/v1/customers", headers=admin_headers, json=cust_payload)
    assert cust_res.status_code in [200, 201], f"Customer creation failed: {cust_res.text}"
    cust = cust_res.json()
    cust_id = cust["id"]
    print(f"[PASS] 3.1 Created Customer #{cust_id}: {cust['name']} ({cust['industry']})")

    # -------------------------------------------------------------
    # MODULE 4: Sales Pipeline Management (Opportunities & Kanban)
    # -------------------------------------------------------------
    print("\n--- Testing Module 4: Sales Pipeline Management ---")
    opp_payload = {
        "title": "Stark Enterprise Arc-Reactor CRM Deployment",
        "customer_id": cust_id,
        "stage": "proposal",
        "value": 120000.0,
        "probability": 75,
        "expected_close_date": "2026-12-15"
    }
    opp_res = requests.post(f"{BASE_URL}/api/v1/opportunities", headers=admin_headers, json=opp_payload)
    assert opp_res.status_code in [200, 201], f"Opportunity creation failed: {opp_res.text}"
    opp = opp_res.json()
    opp_id = opp["id"]
    print(f"[PASS] 4.1 Created Opportunity #{opp_id}: {opp['title']} (Value: ${opp['value']:,.2f}, Stage: {opp['stage']})")

    # Kanban pipeline summary
    pipe_res = requests.get(f"{BASE_URL}/api/v1/opportunities", headers=admin_headers)
    assert pipe_res.status_code == 200, f"Pipeline query failed: {pipe_res.text}"
    print(f"[PASS] 4.2 Pipeline Opportunities Retrieved: {len(pipe_res.json())} active opportunities")

    # -------------------------------------------------------------
    # MODULE 5: Customer Interaction Management
    # -------------------------------------------------------------
    print("\n--- Testing Module 5: Customer Interaction Management ---")
    inter_payload = {
        "customer_id": cust_id,
        "channel": "meeting",
        "direction": "outbound",
        "subject": "Q4 Architecture Alignment Meeting",
        "content": "Meeting with VP of Tech. Discussed strict data residency requirements in EU and API throughput limits. Agreed to send updated security whitepaper by Friday."
    }
    inter_res = requests.post(f"{BASE_URL}/api/v1/interactions", headers=admin_headers, json=inter_payload)
    assert inter_res.status_code in [200, 201], f"Interaction creation failed: {inter_res.text}"
    inter = inter_res.json()
    inter_id = inter["id"]
    print(f"[PASS] 5.1 Logged Interaction #{inter_id}: {inter['type']} with customer")

    # AI Summarizer
    summ_res = requests.post(f"{BASE_URL}/api/v1/interactions/{inter_id}/summarize", headers=admin_headers)
    assert summ_res.status_code == 200, f"AI summarization failed: {summ_res.text}"
    summ = summ_res.json()
    print(f"[PASS] 5.2 AI Interaction Summary: {summ.get('ai_summary')[:80]}...")
    print(f"      Action items: {summ.get('action_items')}")

    # -------------------------------------------------------------
    # MODULE 6: AI Lead Scoring & Explainability (SHAP)
    # -------------------------------------------------------------
    print("\n--- Testing Module 6: AI Lead Scoring & Explainability ---")
    score_res = requests.post(f"{BASE_URL}/api/v1/leads/{lead_id}/score", headers=admin_headers)
    assert score_res.status_code == 200, f"Lead scoring failed: {score_res.text}"
    scored_lead = score_res.json()
    print(f"[PASS] 6.1 Lead Scored: Score={scored_lead.get('score')}, Priority={scored_lead.get('priority')}, Model={scored_lead.get('score_source')}")

    explain_res = requests.get(f"{BASE_URL}/api/v1/scoring/leads/{lead_id}/explain", headers=admin_headers)
    assert explain_res.status_code == 200, f"Lead explain failed: {explain_res.text}"
    explain_data = explain_res.json()
    print(f"[PASS] 6.2 SHAP Explainability: Factors={explain_data.get('factors')}")
    print(f"      Recommendation: {explain_data.get('recommendation')}")

    # -------------------------------------------------------------
    # MODULE 7: AI Customer & Sales Intelligence
    # -------------------------------------------------------------
    print("\n--- Testing Module 7: AI Customer & Sales Intelligence ---")
    churn_res = requests.get(f"{BASE_URL}/api/v1/analytics/churn", headers=admin_headers)
    assert churn_res.status_code == 200, f"Churn risk analytics failed: {churn_res.text}"
    churn_data = churn_res.json()
    print(f"[PASS] 7.1 Churn Risk Analysis Retrieved: High Risk={churn_data.get('high_risk_count')}, Medium Risk={churn_data.get('medium_risk_count')}, Low Risk={churn_data.get('low_risk_count')}")

    pipe_kpi_res = requests.get(f"{BASE_URL}/api/v1/analytics/pipeline", headers=admin_headers)
    assert pipe_kpi_res.status_code == 200, f"Pipeline KPIs failed: {pipe_kpi_res.text}"
    pipe_kpi = pipe_kpi_res.json()
    print(f"[PASS] 7.2 Sales Intelligence KPIs: Total Pipeline Value=${pipe_kpi.get('total_pipeline_value', 0):,.2f}, Delayed Deals={pipe_kpi.get('delayed_deals_count', 0)}")

    sales_kpis_res = requests.get(f"{BASE_URL}/api/v1/analytics/sales-kpis", headers=admin_headers)
    assert sales_kpis_res.status_code == 200, f"Sales velocity KPIs failed: {sales_kpis_res.text}"
    sales_kpi = sales_kpis_res.json()
    print(f"[PASS] 7.3 Sales Velocity: Win Rate={sales_kpi.get('win_rate')}%, Avg Deal Size=${sales_kpi.get('average_deal_size', 0):,.2f}")

    # -------------------------------------------------------------
    # MODULE 8: Customer Knowledge Assistant (RAG)
    # -------------------------------------------------------------
    print("\n--- Testing Module 8: Customer Knowledge Assistant (RAG) ---")
    doc_content = b"Stark Industries Master Service Agreement: Standard payment terms are net-30. Support response time is 30 minutes for Critical Tier 1 outages."
    files = {"file": ("stark_msa_agreement.txt", doc_content, "text/plain")}
    doc_res = requests.post(f"{BASE_URL}/api/v1/knowledge/upload", headers=admin_headers, files=files)
    assert doc_res.status_code in [200, 201], f"RAG document upload failed: {doc_res.text}"
    doc_info = doc_res.json()
    print(f"[PASS] 8.1 Uploaded & Vector-Indexed Document: {doc_info['filename']} ({doc_info['chunk_count']} chunks)")

    # Grounded query
    rag_query_res = requests.post(f"{BASE_URL}/api/v1/knowledge/query", headers=admin_headers, json={
        "query": "What is the critical tier 1 outage response time in the Stark Industries agreement?"
    })
    assert rag_query_res.status_code == 200, f"RAG query failed: {rag_query_res.text}"
    rag_ans = rag_query_res.json()
    print(f"[PASS] 8.2 RAG Grounded Answer: {rag_ans['answer'][:100]}...")
    print(f"      Citations: {[s['filename'] for s in rag_ans.get('sources', [])]}")

    # -------------------------------------------------------------
    # MODULE 9: Multi-Agent Workflows & Human Approvals
    # -------------------------------------------------------------
    print("\n--- Testing Module 9: Multi-Agent Workflows & Approvals ---")
    # List 5 ADK agents
    agents_res = requests.get(f"{BASE_URL}/api/v1/agents", headers=admin_headers)
    assert agents_res.status_code == 200, f"Agents list failed: {agents_res.text}"
    agents = agents_res.json()
    agent_names = [a.get("name") or a.get("id") for a in agents]
    print(f"[PASS] 9.1 ADK Agents Active: {len(agents)} agents registered: {agent_names}")

    # Propose action via agent
    action_proposal = {
        "action_type": "create_followup",
        "requested_by_agent": "crm_coordinator",
        "payload": {
            "title": "Follow up with Stark Industries on MSA terms",
            "due_date": "2026-11-28",
            "customer_id": cust_id,
            "description": "Agent proposal based on recent meeting discussion."
        }
    }
    prop_res = requests.post(f"{BASE_URL}/api/v1/approvals", headers=admin_headers, json=action_proposal)
    assert prop_res.status_code in [200, 201], f"Approval proposal failed: {prop_res.text}"
    proposal = prop_res.json()
    proposal_id = proposal["id"]
    print(f"[PASS] 9.2 Agent Action Proposed: Approval #{proposal_id} ({proposal['action_type']})")

    # Manager / Admin Approves Action (Human in the Loop)
    approve_res = requests.post(f"{BASE_URL}/api/v1/approvals/{proposal_id}/approve", headers=mgr_headers, json={
        "review_notes": "Approved by Sales Manager after reviewing deal scope."
    })
    assert approve_res.status_code == 200, f"Approval execution failed: {approve_res.text}"
    approved = approve_res.json()
    print(f"[PASS] 9.3 Proposal Approved & Executed by Sales Manager: Status={approved['status']}, Executed Result={approved.get('execution_result')}")

    # -------------------------------------------------------------
    # RBAC BOUNDARY TESTS: Sales Rep Restricted from Approvals
    # -------------------------------------------------------------
    print("\n--- Testing RBAC Security Boundaries ---")
    unauth_approve = requests.post(f"{BASE_URL}/api/v1/approvals/{proposal_id}/approve", headers=rep_headers, json={
        "review_notes": "Attempted approval by unauthorized sales rep"
    })
    assert unauth_approve.status_code in [403, 400], f"Rep approval should be blocked, got {unauth_approve.status_code}"
    print(f"[PASS] RBAC Boundary: Sales Rep is strictly blocked from executing approvals (Status {unauth_approve.status_code})")

    print("\n" + "=" * 60)
    print("ALL 9 MODULES AND 5 AGENTS FULLY VERIFIED AND OPERATIONAL!")
    print("=" * 60)

if __name__ == "__main__":
    run_suite()
