from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.deps import get_current_user, require_role
from app.services.customer_service import customer_service
from app.repositories.customer_repo import customer_repo
from app.models.customer import CustomerStatus
from app.models.user import User, UserRole
from app.schemas.customer import CustomerCreate, CustomerUpdate, CustomerResponse, CustomerConvertRequest
from app.schemas.interaction import InteractionResponse
from app.schemas.common import MessageResponse

router = APIRouter(prefix="/customers", tags=["Customers"])


@router.get("", response_model=List[CustomerResponse])
def list_customers(
    query: Optional[str] = Query(None),
    status: Optional[CustomerStatus] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve customer accounts with tenancy filtering."""
    return customer_service.list_customers(
        db=db,
        current_user=current_user,
        query=query,
        status=status,
        skip=skip,
        limit=limit,
    )


@router.post("", response_model=CustomerResponse, status_code=status.HTTP_201_CREATED)
def create_customer(
    customer_in: CustomerCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new customer account directly."""
    return customer_service.create_customer(db, customer_in, current_user=current_user)


@router.post("/convert", response_model=CustomerResponse)
def convert_lead(
    convert_data: CustomerConvertRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Convert an existing qualified lead into a customer and linked deal."""
    try:
        res = customer_service.convert_lead_to_customer(db, convert_data, current_user=current_user)
        return res["customer"]
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.get("/{id}", response_model=CustomerResponse)
def get_customer(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get single customer 360 profile."""
    customer = customer_repo.get(db, id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    if current_user.role == UserRole.SALES_REP and customer.owner_id and customer.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    return customer


@router.patch("/{id}", response_model=CustomerResponse)
def update_customer(
    id: str,
    customer_in: CustomerUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update customer account details."""
    customer = customer_repo.get(db, id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer_repo.update(db, customer, customer_in.model_dump(exclude_unset=True))


@router.get("/{id}/timeline", response_model=List[InteractionResponse])
def get_customer_timeline(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get chronological communication timeline for customer."""
    from app.repositories.interaction_repo import interaction_repo
    return interaction_repo.get_by_customer(db, id)


@router.delete("/{id}", response_model=MessageResponse)
def delete_customer(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.ADMIN])),
):
    """Delete a customer record (admin only)."""
    deleted = customer_repo.remove(db, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Customer not found")
    return MessageResponse(message="Customer deleted successfully")
