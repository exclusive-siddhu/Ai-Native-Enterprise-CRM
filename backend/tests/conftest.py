import pytest
from typing import Generator
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool
from sqlalchemy.orm import sessionmaker, Session
from app.db.base import Base
from app.main import app
from app.db.session import get_db
from app.core.security import create_access_token
from app.models.user import User, UserRole
from app.core.security import hash_password
from app.core.config import settings

# Force mock mode and testing settings
settings.MOCK_LLM = True
settings.ALLOW_FAKE_EMBEDDINGS = True
settings.ENVIRONMENT = "test"

# Use in-memory SQLite with StaticPool so all connections share the same memory DB without file locking
test_engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    Base.metadata.create_all(bind=test_engine)
    db = TestingSessionLocal()
    admin = User(
        email="test_admin@crm.internal",
        password_hash=hash_password("AdminPass123!"),
        full_name="Test Admin",
        role=UserRole.ADMIN,
        is_active=True,
    )
    manager = User(
        email="test_manager@crm.internal",
        password_hash=hash_password("ManagerPass123!"),
        full_name="Test Manager",
        role=UserRole.MANAGER,
        is_active=True,
    )
    rep = User(
        email="test_rep@crm.internal",
        password_hash=hash_password("RepPass123!"),
        full_name="Test SalesRep",
        role=UserRole.SALES_REP,
        is_active=True,
    )
    db.add_all([admin, manager, rep])
    db.commit()
    db.close()
    yield
    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture
def db_session() -> Generator[Session, None, None]:
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture
def client() -> Generator[TestClient, None, None]:
    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture
def admin_headers(db_session: Session):
    admin = db_session.query(User).filter(User.email == "test_admin@crm.internal").first()
    token = create_access_token({"sub": admin.id, "email": admin.email, "role": admin.role.value})
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def manager_headers(db_session: Session):
    manager = db_session.query(User).filter(User.email == "test_manager@crm.internal").first()
    token = create_access_token({"sub": manager.id, "email": manager.email, "role": manager.role.value})
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def rep_headers(db_session: Session):
    rep = db_session.query(User).filter(User.email == "test_rep@crm.internal").first()
    token = create_access_token({"sub": rep.id, "email": rep.email, "role": rep.role.value})
    return {"Authorization": f"Bearer {token}"}
