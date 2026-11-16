from typing import Optional, List, Dict, Any
from sqlalchemy.orm import Session
from app.repositories.lead_repo import lead_repo
from app.models.lead import Lead, LeadStatus, LeadPriority
from app.models.user import User, UserRole
from app.schemas.lead import LeadCreate, LeadUpdate
from app.services.activity_service import activity_service


class LeadService:
    @staticmethod
    def calculate_rule_based_score(lead_data: Dict[str, Any], interaction_count: int = 0) -> Dict[str, Any]:
        """Compute transparent deterministic baseline score and explanation."""
        score = 20.0
        factors = {}

        # 1. Lead Source
        source = lead_data.get("source", "Website").lower()
        if source in ["referral", "partner"]:
            score += 25.0
            factors["source"] = {"delta": +25.0, "reason": f"High intent source ({source})"}
        elif source in ["website", "inbound"]:
            score += 15.0
            factors["source"] = {"delta": +15.0, "reason": "Standard inbound source"}
        else:
            factors["source"] = {"delta": 0.0, "reason": f"Outbound/Cold source ({source})"}

        # 2. Industry Weight
        industry = lead_data.get("industry", "").lower()
        if industry in ["technology", "finance", "healthcare", "saas"]:
            score += 20.0
            factors["industry"] = {"delta": +20.0, "reason": f"Target high-value vertical ({industry})"}
        else:
            factors["industry"] = {"delta": +5.0, "reason": "Standard vertical"}
            score += 5.0

        # 3. Email domain validity (corporate vs generic)
        email = lead_data.get("email", "").lower()
        if email and not any(email.endswith(d) for d in ["@gmail.com", "@yahoo.com", "@hotmail.com"]):
            score += 15.0
            factors["corporate_email"] = {"delta": +15.0, "reason": "Corporate business domain"}
        else:
            factors["corporate_email"] = {"delta": 0.0, "reason": "Personal or generic email provider"}

        # 4. Engagement / Interaction count
        if interaction_count > 0:
            int_score = min(interaction_count * 10.0, 30.0)
            score += int_score
            factors["engagement"] = {"delta": +int_score, "reason": f"{interaction_count} prior interaction(s)"}
        else:
            factors["engagement"] = {"delta": 0.0, "reason": "Zero recorded interactions"}

        # Normalize 0 - 100
        final_score = min(max(round(score, 1), 0.0), 100.0)
        
        # Priority mapping
        if final_score >= 75.0:
            priority = LeadPriority.HOT
        elif final_score >= 40.0:
            priority = LeadPriority.WARM
        else:
            priority = LeadPriority.COLD

        return {
            "score": final_score,
            "priority": priority,
            "score_source": "rule_based",
            "factors": factors
        }

    @classmethod
    def create_lead(cls, db: Session, lead_in: LeadCreate, current_user: Optional[User] = None) -> Lead:
        lead_dict = lead_in.model_dump()
        scoring = cls.calculate_rule_based_score(lead_dict)
        lead_dict["score"] = scoring["score"]
        lead_dict["priority"] = scoring["priority"]
        lead_dict["score_source"] = scoring["score_source"]
        lead_dict["score_factors"] = scoring["factors"]

        if not lead_dict.get("owner_id") and current_user:
            lead_dict["owner_id"] = current_user.id

        lead = lead_repo.create(db, lead_dict)
        activity_service.log_activity(
            db=db,
            actor_type="user" if current_user else "system",
            actor_id=current_user.id if current_user else None,
            action="lead_created",
            entity_type="lead",
            entity_id=lead.id,
            details={"email": lead.email, "score": lead.score, "priority": lead.priority.value},
        )
        return lead

    @classmethod
    def update_lead(cls, db: Session, lead_id: str, lead_in: LeadUpdate, current_user: Optional[User] = None) -> Optional[Lead]:
        lead = lead_repo.get(db, lead_id)
        if not lead:
            return None
        updated = lead_repo.update(db, lead, lead_in.model_dump(exclude_unset=True))
        activity_service.log_activity(
            db=db,
            actor_type="user" if current_user else "system",
            actor_id=current_user.id if current_user else None,
            action="lead_updated",
            entity_type="lead",
            entity_id=updated.id,
            details=lead_in.model_dump(exclude_unset=True),
        )
        return updated

    @classmethod
    def recompute_score(cls, db: Session, lead_id: str) -> Optional[Lead]:
        lead = lead_repo.get(db, lead_id)
        if not lead:
            return None
        interaction_count = len(lead.interactions) if lead.interactions else 0
        scoring = cls.calculate_rule_based_score(
            {
                "source": lead.source,
                "industry": lead.industry,
                "email": lead.email,
                "company": lead.company,
            },
            interaction_count=interaction_count,
        )
        lead.score = scoring["score"]
        lead.priority = scoring["priority"]
        lead.score_source = scoring["score_source"]
        lead.score_factors = scoring["factors"]
        db.commit()
        db.refresh(lead)
        return lead

    @classmethod
    def list_leads(
        cls,
        db: Session,
        current_user: User,
        query: Optional[str] = None,
        status: Optional[LeadStatus] = None,
        priority: Optional[LeadPriority] = None,
        skip: int = 0,
        limit: int = 50,
    ) -> List[Lead]:
        owner_id = current_user.id if current_user.role == UserRole.SALES_REP else None
        return lead_repo.search(
            db=db,
            query=query,
            status=status,
            priority=priority,
            owner_id=owner_id,
            skip=skip,
            limit=limit,
        )


lead_service = LeadService()
