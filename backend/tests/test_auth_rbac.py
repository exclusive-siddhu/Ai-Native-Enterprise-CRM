import pytest
from fastapi.testclient import TestClient


def test_login_success(client: TestClient):
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "test_admin@crm.internal", "password": "AdminPass123!"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["role"] == "admin"
    assert "ai_crm_token" in response.cookies


def test_login_case_insensitive(client: TestClient):
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "Test_Admin@CRM.INTERNAL", "password": "AdminPass123!"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["role"] == "admin"


def test_login_invalid_password(client: TestClient):
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "test_admin@crm.internal", "password": "WrongPassword!"},
    )
    assert response.status_code == 401


def test_me_endpoint_with_auth(client: TestClient, admin_headers: dict):
    response = client.get("/api/v1/auth/me", headers=admin_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "test_admin@crm.internal"
    assert data["role"] == "admin"


def test_me_endpoint_unauthorized(client: TestClient):
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401


def test_admin_only_user_creation_forbidden_for_rep(client: TestClient, rep_headers: dict):
    response = client.post(
        "/api/v1/users",
        json={"email": "newuser@crm.internal", "password": "Password123!", "full_name": "New User"},
        headers=rep_headers,
    )
    assert response.status_code == 403


def test_admin_only_user_creation_allowed_for_admin(client: TestClient, admin_headers: dict):
    response = client.post(
        "/api/v1/users",
        json={"email": "newuser2@crm.internal", "password": "Password123!", "full_name": "New User 2"},
        headers=admin_headers,
    )
    assert response.status_code == 201
    assert response.json()["email"] == "newuser2@crm.internal"


def test_change_password_validation_and_success(client: TestClient, admin_headers: dict):
    # Short password
    r1 = client.post(
        "/api/v1/auth/change-password",
        json={"currentPassword": "AdminPass123!", "newPassword": "short", "confirmPassword": "short"},
        headers=admin_headers,
    )
    assert r1.status_code == 400
    assert "at least 8 characters" in r1.json()["detail"]

    # Mismatched passwords
    r2 = client.post(
        "/api/v1/auth/change-password",
        json={"currentPassword": "AdminPass123!", "newPassword": "NewAdminPass1!", "confirmPassword": "DifferentPass1!"},
        headers=admin_headers,
    )
    assert r2.status_code == 400
    assert "do not match" in r2.json()["detail"]

    # Wrong current password
    r3 = client.post(
        "/api/v1/auth/change-password",
        json={"currentPassword": "WrongCurrentPassword!", "newPassword": "NewAdminPass1!", "confirmPassword": "NewAdminPass1!"},
        headers=admin_headers,
    )
    assert r3.status_code == 400
    assert "Current password is incorrect" in r3.json()["detail"]

    # Successful change
    r4 = client.post(
        "/api/v1/auth/change-password",
        json={"currentPassword": "AdminPass123!", "newPassword": "UpdatedAdminPass123!", "confirmPassword": "UpdatedAdminPass123!"},
        headers=admin_headers,
    )
    assert r4.status_code == 200
    assert "Password updated successfully" in r4.json()["message"]


def test_users_stats_manager_and_rep(client: TestClient, manager_headers: dict, rep_headers: dict):
    # Manager access allowed
    r_mgr = client.get("/api/v1/auth/users-stats", headers=manager_headers)
    assert r_mgr.status_code == 200
    data = r_mgr.json()
    assert "total_users" in data
    assert "active_users" in data
    assert "by_role" in data
    assert "users" in data
    assert data["total_users"] >= 3

    # Rep access forbidden
    r_rep = client.get("/api/v1/auth/users-stats", headers=rep_headers)
    assert r_rep.status_code == 403


def test_production_rejects_weak_or_placeholder_jwt_secret():
    import pytest
    from app.core.config import Settings

    with pytest.raises(ValueError, match="JWT_SECRET"):
        Settings(
            ENVIRONMENT="production",
            JWT_SECRET="super_secret_jwt_key_replace_in_production_min_32_chars",
        )

    with pytest.raises(ValueError, match="JWT_SECRET"):
        Settings(ENVIRONMENT="production", JWT_SECRET="too_short_secret")

    strong = Settings(
        ENVIRONMENT="production",
        JWT_SECRET="a" * 64,
    )
    assert len(strong.JWT_SECRET) >= 32

