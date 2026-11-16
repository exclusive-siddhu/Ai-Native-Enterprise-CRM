from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from app.models.activity_log import ActivityLog


class ActivityService:
    @staticmethod
    def log_activity(
        db: Session,
        actor_type: str,  # user | agent | system
        action: str,      # lead_created, status_updated, proposal_executed, etc.
        entity_type: str, # lead | customer | opportunity | followup | approval
        entity_id: Optional[str] = None,
        actor_id: Optional[str] = None,
        details: Optional[Dict[str, Any]] = None,
    ) -> ActivityLog:
        """Record an immutable audit trail entry."""
        log_entry = ActivityLog(
            actor_type=actor_type,
            actor_id=actor_id,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            details=details or {},
        )
        db.add(log_entry)
        db.commit()
        db.refresh(log_entry)
        return log_entry


activity_service = ActivityService()
