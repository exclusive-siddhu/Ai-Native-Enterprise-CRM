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
