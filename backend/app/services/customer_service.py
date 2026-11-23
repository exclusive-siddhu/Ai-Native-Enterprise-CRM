from typing import Optional, List, Dict, Any
from sqlalchemy.orm import Session
from app.repositories.customer_repo import customer_repo
from app.repositories.lead_repo import lead_repo
from app.repositories.opportunity_repo import opportunity_repo
from app.models.customer import Customer, CustomerStatus
from app.models.lead import Lead, LeadStatus
from app.models.opportunity import Opportunity, OpportunityStage, OpportunityOutcome
from app.models.user import User, UserRole
from app.schemas.customer import CustomerCreate, CustomerUpdate, CustomerConvertRequest
from app.services.activity_service import activity_service


class CustomerService:
    @staticmethod
    def list_customers(
        db: Session,
        current_user: User,
        query: Optional[str] = None,
        status: Optional[CustomerStatus] = None,
        skip: int = 0,
        limit: int = 50,
    ) -> List[Customer]:
        owner_id = current_user.id if current_user.role == UserRole.SALES_REP else None
        return customer_repo.search(
            db=db,
            query=query,
            status=status,
            owner_id=owner_id,
            skip=skip,
            limit=limit,
        )

    @staticmethod
    def create_customer(db: Session, customer_in: CustomerCreate, current_user: Optional[User] = None) -> Customer:
        data = customer_in.model_dump()
        if not data.get("owner_id") and current_user:
            data["owner_id"] = current_user.id

        # Preserve extra metadata from frontend forms in notes
        extra_info = []
        domain = data.pop("domain", None)
        tier = data.pop("tier", None)
        mrr = data.pop("mrr", None)
        data.pop("company_name", None)

        if domain:
            extra_info.append(f"Domain: {domain}")
        if tier:
            extra_info.append(f"Tier: {tier}")
        if mrr:
            extra_info.append(f"MRR: ${float(mrr):,.2f}")

        if extra_info:
            existing = data.get("notes") or ""
            data["notes"] = (existing + "\n" + " | ".join(extra_info)).strip()

        customer = customer_repo.create(db, data)
        activity_service.log_activity(
            db=db,
            actor_type="user" if current_user else "system",
            actor_id=current_user.id if current_user else None,
            action="customer_created",
            entity_type="customer",
            entity_id=customer.id,
            details={"email": customer.email, "company": customer.company},
        )
        return customer

    @staticmethod
    def convert_lead_to_customer(
        db: Session,
        convert_data: CustomerConvertRequest,
        current_user: User,
    ) -> Dict[str, Any]:
        """Convert a qualified lead into a new customer record and linked opportunity."""
        lead = lead_repo.get(db, convert_data.lead_id)
        if not lead:
            raise ValueError(f"Lead with id {convert_data.lead_id} not found")

        # 1. Create customer
        customer_data = {
            "name": f"{lead.first_name} {lead.last_name}",
            "email": lead.email,
            "phone": lead.phone,
            "company": lead.company,
            "industry": lead.industry,
            "status": CustomerStatus.ACTIVE,
            "owner_id": lead.owner_id or current_user.id,
            "notes": f"Converted from Lead #{lead.id}. Prior notes: {lead.notes or 'None'}",
        }
        customer = customer_repo.create(db, customer_data)

        # 2. Update lead status
        lead.status = LeadStatus.CONVERTED
        lead.converted_customer_id = customer.id

        # 3. Create opportunity if requested
        created_opp = None
        if convert_data.opportunity_title:
            opp_data = {
                "title": convert_data.opportunity_title,
                "lead_id": lead.id,
                "customer_id": customer.id,
                "stage": OpportunityStage.DISCOVERY,
                "value": convert_data.opportunity_value or 0.0,
                "outcome": OpportunityOutcome.OPEN,
                "owner_id": customer.owner_id,
            }
            created_opp = opportunity_repo.create(db, opp_data)

        db.commit()
        db.refresh(lead)

        activity_service.log_activity(
            db=db,
            actor_type="user",
            actor_id=current_user.id,
            action="lead_converted_to_customer",
            entity_type="customer",
            entity_id=customer.id,
            details={"lead_id": lead.id, "opportunity_id": created_opp.id if created_opp else None},
        )

        return {
            "customer": customer,
            "lead": lead,
            "opportunity": created_opp,
        }


customer_service = CustomerService()
