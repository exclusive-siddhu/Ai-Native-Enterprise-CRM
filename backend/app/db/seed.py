from datetime import datetime, date, timedelta, timezone
from sqlalchemy.orm import Session
from app.models.user import User, UserRole
from app.models.lead import Lead, LeadStatus, LeadPriority
from app.models.customer import Customer, CustomerStatus
from app.models.opportunity import Opportunity, OpportunityStage, OpportunityOutcome
from app.models.interaction import Interaction, InteractionType
from app.models.followup import Followup, FollowupStatus, FollowupCreatedByType
from app.models.approval import Approval, ApprovalStatus
from app.models.document import Document, DocumentChunk, DocumentStatus
from app.core.security import hash_password
from app.core.logging import logger
from app.rag.embeddings import generate_embedding


def seed_database(db: Session):
    """Seed initial team users, leads, customers, and opportunities if database is unseeded."""
    # Check if users exist
    admin_exists = db.query(User).filter(User.email == "admin@crm.internal").first()
    if admin_exists:
        return

    logger.info("Seeding initial database with users, CRM entities, and AI knowledge records...")

    # 1. Seed Users
    admin = User(
        email="admin@crm.internal",
        password_hash=hash_password("AdminPass123!"),
        full_name="Sarah Administrator",
        role=UserRole.ADMIN,
        is_active=True,
    )
    manager = User(
        email="manager@crm.internal",
        password_hash=hash_password("ManagerPass123!"),
        full_name="David SalesManager",
        role=UserRole.MANAGER,
        is_active=True,
    )
    rep = User(
        email="rep@crm.internal",
        password_hash=hash_password("RepPass123!"),
        full_name="Alex SalesRep",
        role=UserRole.SALES_REP,
        is_active=True,
    )
    db.add_all([admin, manager, rep])
    db.commit()
    db.refresh(admin)
    db.refresh(manager)
    db.refresh(rep)

    # 2. Seed Leads
    leads_data = [
        {
            "first_name": "Jordan",
            "last_name": "Bell",
            "email": "jordan.bell@apextech.io",
            "phone": "+1-555-0144",
            "company": "ApexTech Innovations",
            "industry": "technology",
            "source": "referral",
            "status": LeadStatus.NEW,
            "score": 85.0,
            "priority": LeadPriority.HOT,
            "score_source": "rule_based",
            "owner_id": rep.id,
            "notes": "Fast growing fintech SaaS. Interested in 200 seat enterprise license.",
            "score_factors": {
                "source": {"delta": 25.0, "reason": "High intent referral"},
                "industry": {"delta": 20.0, "reason": "Target technology vertical"},
                "domain": {"delta": 15.0, "reason": "Verified corporate domain"},
            }
        },
        {
            "first_name": "Elena",
            "last_name": "Rostova",
            "email": "e.rostova@globalcapital.com",
            "phone": "+1-555-0182",
            "company": "Global Capital Partners",
            "industry": "finance",
            "source": "website",
            "status": LeadStatus.CONTACTED,
            "score": 75.0,
            "priority": LeadPriority.HOT,
            "score_source": "ml_model",
            "owner_id": rep.id,
            "notes": "Requested security whitepaper and SSO documentation.",
            "score_factors": {
                "interaction_frequency": {"delta": 20.0, "reason": "3 recorded touches"},
                "industry": {"delta": 20.0, "reason": "Finance tier"},
            }
        },
        {
            "first_name": "Marcus",
            "last_name": "Vance",
            "email": "marcus@retailflow.net",
            "phone": "+1-555-0199",
            "company": "RetailFlow Logistics",
            "industry": "retail",
            "source": "outbound",
            "status": LeadStatus.CONTACTED,
            "score": 48.0,
            "priority": LeadPriority.WARM,
            "score_source": "rule_based",
            "owner_id": rep.id,
            "notes": "Looking to replace legacy CRM by Q3.",
        },
        {
            "first_name": "Chloe",
            "last_name": "Bennett",
            "email": "chloe92@gmail.com",
            "phone": "+1-555-0120",
            "company": "Bennett Consulting",
            "industry": "other",
            "source": "event",
            "status": LeadStatus.NEW,
            "score": 25.0,
            "priority": LeadPriority.COLD,
            "score_source": "rule_based",
            "owner_id": rep.id,
            "notes": "Met at regional networking mixer.",
        }
    ]

    created_leads = []
    for ld in leads_data:
        l = Lead(**ld)
        db.add(l)
        created_leads.append(l)
    db.commit()
    for l in created_leads:
        db.refresh(l)

    # 3. Seed Customers
    customers_data = [
        {
            "name": "Acme Industrial Corp",
            "email": "contact@acmeindustrial.com",
            "phone": "+1-555-0101",
            "company": "Acme Industrial Corp",
            "industry": "manufacturing",
            "status": CustomerStatus.ACTIVE,
            "owner_id": rep.id,
            "churn_risk_score": 0.12,
            "churn_risk_source": "ml_model",
            "shap_factors": [
                {"feature": "days_since_last_interaction", "importance": -0.22, "direction": "decreases_risk"},
                {"feature": "total_won_value", "importance": -0.35, "direction": "decreases_risk"}
            ],
            "notes": "Premier customer since 2024. Active 300 user deployment.",
        },
        {
            "name": "CloudNova Systems",
            "email": "procurement@cloudnova.io",
            "phone": "+1-555-0155",
            "company": "CloudNova Systems",
            "industry": "technology",
            "status": CustomerStatus.AT_RISK,
            "owner_id": rep.id,
            "churn_risk_score": 0.74,
            "churn_risk_source": "ml_model",
            "shap_factors": [
                {"feature": "days_since_last_interaction", "importance": 0.45, "direction": "increases_risk"},
                {"feature": "overdue_followups_count", "importance": 0.28, "direction": "increases_risk"}
            ],
            "notes": "No interaction logged in 45 days. Needs urgent executive touchpoint.",
        }
    ]

    created_customers = []
    for cd in customers_data:
        c = Customer(**cd)
        db.add(c)
        created_customers.append(c)
    db.commit()
    for c in created_customers:
        db.refresh(c)

    # 4. Seed Opportunities
    today = date.today()
    opps_data = [
        {
            "title": "ApexTech Enterprise Suite",
            "lead_id": created_leads[0].id,
            "stage": OpportunityStage.PROPOSAL,
            "value": 45000.0,
            "expected_close_date": today + timedelta(days=20),
            "outcome": OpportunityOutcome.OPEN,
            "owner_id": rep.id,
        },
        {
            "title": "Global Capital Platform Expansion",
            "lead_id": created_leads[1].id,
            "stage": OpportunityStage.DISCOVERY,
            "value": 75000.0,
            "expected_close_date": today + timedelta(days=45),
            "outcome": OpportunityOutcome.OPEN,
            "owner_id": rep.id,
        },
        {
            "title": "CloudNova Annual Maintenance Renewal",
            "customer_id": created_customers[1].id,
            "stage": OpportunityStage.NEGOTIATION,
            "value": 28000.0,
            "expected_close_date": today - timedelta(days=5),  # Stalled / delayed deal!
            "outcome": OpportunityOutcome.OPEN,
            "owner_id": rep.id,
        },
        {
            "title": "Acme Industrial Phase 1 Rollout",
            "customer_id": created_customers[0].id,
            "stage": OpportunityStage.CLOSED_WON,
            "value": 62000.0,
            "expected_close_date": today - timedelta(days=60),
            "outcome": OpportunityOutcome.WON,
            "owner_id": rep.id,
        }
    ]

    for od in opps_data:
        db.add(Opportunity(**od))
    db.commit()

    # 5. Seed Interactions
    inter1 = Interaction(
        lead_id=created_leads[0].id,
        type=InteractionType.CALL,
        raw_notes="Spoke with Jordan Bell. Reviewed enterprise pricing tiers and multi-region data residency requirements.",
        ai_summary="Client confirmed enterprise interest; requested quote for 200 seats with European cloud residency.",
        action_items=["Draft proposal with EU datacenter addon", "Schedule review call with VP of Engineering"],
        summary_source="llm",
        created_by=rep.id,
    )
    db.add(inter1)
    db.commit()

    # 6. Seed Follow-ups
    f1 = Followup(
        lead_id=created_leads[0].id,
        title="Send finalized enterprise proposal to Jordan Bell",
        due_date=today + timedelta(days=2),
        status=FollowupStatus.PENDING,
        assigned_to=rep.id,
        created_by_type=FollowupCreatedByType.USER,
    )
    f2 = Followup(
        customer_id=created_customers[1].id,
        title="Urgent account check-in with CloudNova VP",
        due_date=today - timedelta(days=2),  # Overdue
        status=FollowupStatus.PENDING,
        assigned_to=rep.id,
        created_by_type=FollowupCreatedByType.AGENT,
    )
    db.add_all([f1, f2])
    db.commit()

    # 7. Seed Sample Approval Proposal
    appr1 = Approval(
        action_type="create_followup",
        payload={
            "title": "AI Recommended Outreach: ApexTech Technical Architecture Q&A",
            "due_date": str(today + timedelta(days=3)),
            "lead_id": created_leads[0].id,
            "description": "Autonomous proposal generated after lead score surpassed 80 threshold.",
            "assigned_to": rep.id,
        },
        status=ApprovalStatus.PENDING,
        requested_by_agent="crm_coordinator",
        requested_by_user_id=rep.id,
    )
    db.add(appr1)
    db.commit()

    # 8. Seed Knowledge Document & Chunks for RAG
    doc = Document(
        customer_id=created_customers[0].id,
        filename="Standard_Enterprise_SLA_and_Pricing.txt",
        content_type="text/plain",
        file_size_bytes=520,
        file_path="uploads/Standard_Enterprise_SLA_and_Pricing.txt",
        uploaded_by=admin.id,
        status=DocumentStatus.INDEXED,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    sample_doc_text = (
        "Enterprise CRM Service Level Agreement (SLA): Standard enterprise support includes 99.9% uptime guarantee, "
        "24/7 dedicated support phone line, and a 1-hour response SLA for severity-1 incidents. "
        "Standard pricing tier starts at $75 per user per month with annual billing. Custom data residency is available "
        "in US, EU, and APAC AWS regions at no additional charge."
    )
    doc_chunk = DocumentChunk(
        document_id=doc.id,
        chunk_index=0,
        text_content=sample_doc_text,
        embedding=generate_embedding(sample_doc_text),
    )
    db.add(doc_chunk)
    db.commit()

    logger.info("Database seeding successfully completed!")
