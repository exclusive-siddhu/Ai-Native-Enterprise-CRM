from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import select, or_
from app.repositories.base import BaseRepository
from app.models.customer import Customer, CustomerStatus


class CustomerRepository(BaseRepository[Customer]):
    def __init__(self):
        super().__init__(Customer)

    def search(
        self,
        db: Session,
        query: Optional[str] = None,
        status: Optional[CustomerStatus] = None,
        owner_id: Optional[str] = None,
        skip: int = 0,
        limit: int = 50,
    ) -> List[Customer]:
        stmt = select(Customer)
        if query:
            q = f"%{query}%"
            stmt = stmt.where(
                or_(
                    Customer.name.ilike(q),
                    Customer.email.ilike(q),
                    Customer.company.ilike(q),
                )
            )
        if status:
            stmt = stmt.where(Customer.status == status)
        if owner_id:
            stmt = stmt.where(Customer.owner_id == owner_id)
        stmt = stmt.order_by(Customer.created_at.desc()).offset(skip).limit(limit)
        return list(db.execute(stmt).scalars().all())


customer_repo = CustomerRepository()
