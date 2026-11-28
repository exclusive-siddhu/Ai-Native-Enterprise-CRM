from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.deps import get_current_user, require_role
from app.services.approval_service import approval_service, ConflictError
from app.repositories.approval_repo import approval_repo
from app.models.approval import Approval, ApprovalStatus
from app.models.user import User, UserRole
from app.schemas.approval import ApprovalResponse, ApprovalActionRequest, ApprovalCreateRequest

router = APIRouter(prefix="/approvals", tags=["Human Approval Workflows"])


@router.post("", response_model=ApprovalResponse, status_code=status.HTTP_201_CREATED)
def propose_action(
    request: ApprovalCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Submit an action proposal from an AI agent or workflow for human supervisor approval.
    Whitelists and schema-validates payload; creates PENDING approval row.
    """
    try:
        appr = approval_service.propose_action(
            db=db,
            request=request,
            current_user=current_user,
        )
        return approval_service.serialize(db, appr)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.get("", response_model=List[ApprovalResponse])
def list_approvals(
    status_filter: Optional[ApprovalStatus] = Query(None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    List action proposals submitted by AI agents or users with requester/decider attribution.
    """
    rows = approval_repo.get_by_status(db, status_filter) if status_filter else approval_repo.get_multi(db, limit=100)
    return [approval_service.serialize(db, r) for r in rows]


@router.get("/pending/count")
def get_pending_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get total count of currently pending approval proposals."""
    pending = approval_repo.get_pending(db)
    return {"count": len(pending)}


@router.get("/{id}", response_model=ApprovalResponse)
def get_approval(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Inspect proposed action payload, requested agent, and diff."""
    approval = approval_repo.get(db, id)
    if not approval:
        raise HTTPException(status_code=404, detail="Approval proposal not found")
    return approval_service.serialize(db, approval)


@router.post("/{id}/approve", response_model=ApprovalResponse)
def approve_proposal(
    id: str,
    action_req: ApprovalActionRequest = ApprovalActionRequest(),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.ADMIN, UserRole.MANAGER, UserRole.SALES_MANAGER])),
):
    """
    Approve and execute a proposed agent action.
    Restricted to Sales Managers and Administrators (sales_rep or self-approval receives 403).
    Executes transactionally with row lock.
    """
    note = action_req.decision_note or action_req.review_notes or action_req.reason
    try:
        appr = approval_service.approve_and_execute(
            db=db,
            approval_id=id,
            reviewer=current_user,
            review_notes=note,
        )
        return approval_service.serialize(db, appr)
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))
    except ConflictError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.post("/{id}/reject", response_model=ApprovalResponse)
def reject_proposal(
    id: str,
    action_req: ApprovalActionRequest = ApprovalActionRequest(),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.ADMIN, UserRole.MANAGER, UserRole.SALES_MANAGER])),
):
    """
    Reject an agent proposed action.
    Restricted to Sales Managers and Administrators (self-rejection receives 403).
    """
    note = action_req.decision_note or action_req.reason or action_req.review_notes
    try:
        appr = approval_service.reject_proposal(
            db=db,
            approval_id=id,
            reviewer=current_user,
            review_notes=note,
        )
        return approval_service.serialize(db, appr)
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))
    except ConflictError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
