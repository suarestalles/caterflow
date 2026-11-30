
from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient

from app.core.security import (
    create_access_token,
    hash_password,
)
from app.db.session import get_db
from app.main import app
from app.models.membership import Membership
from app.models.platform_admin import PlatformAdmin
from app.models.tenant import Tenant
from app.models.user import User
from app.services.auth import create_tenant_selection


@pytest.fixture
def client(db_session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()


def create_user(
    db_session,
    email="auth-api@caterflow.com",
    active=True,
):
    user = User(
        full_name="Authentication API User",
        email=email,
        password_hash=hash_password("StrongPassword123!"),
        is_active=active,
    )
    db_session.add(user)
    db_session.flush()
    return user


def create_tenant(
    db_session,
    name="Test Tenant",
    active=True,
):
    tenant = Tenant(
        name=name,
        is_active=active,
    )
    db_session.add(tenant)
    db_session.flush()
    return tenant


def add_membership(db_session, user, tenant):
    membership = Membership(
        user_id=user.id,
        tenant_id=tenant.id,
    )
    db_session.add(membership)
    db_session.flush()
    return membership


def test_login_with_single_tenant_returns_session(
    client,
    db_session,
):
    user = create_user(db_session)
    tenant = create_tenant(db_session)
    add_membership(db_session, user, tenant)

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": user.email,
            "password": "StrongPassword123!",
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["requires_tenant_selection"] is False
    assert data["access_token"]
    assert data["refresh_token"]
    assert data["selection_token"] is None
    assert data["tenants"] == []


def test_login_with_multiple_tenants_requires_selection(
    client,
    db_session,
):
    user = create_user(db_session)

    tenant_a = create_tenant(db_session, "ALUA Catering")
    tenant_b = create_tenant(db_session, "Test Catering")

    add_membership(db_session, user, tenant_a)
    add_membership(db_session, user, tenant_b)

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": user.email,
            "password": "StrongPassword123!",
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["requires_tenant_selection"] is True
    assert data["selection_token"]
    assert data["access_token"] is None
    assert data["refresh_token"] is None

    returned_tenants = {
        tenant["id"]: tenant["name"]
        for tenant in data["tenants"]
    }

    assert returned_tenants == {
        str(tenant_a.id): "ALUA Catering",
        str(tenant_b.id): "Test Catering",
    }


def test_login_without_active_tenants_returns_forbidden(
    client,
    db_session,
):
    user = create_user(db_session)
    inactive_tenant = create_tenant(
        db_session,
        active=False,
    )
    add_membership(db_session, user, inactive_tenant)

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": user.email,
            "password": "StrongPassword123!",
        },
    )

    assert response.status_code == 403


def test_login_with_invalid_password_returns_unauthorized(
    client,
    db_session,
):
    user = create_user(db_session)
    tenant = create_tenant(db_session)
    add_membership(db_session, user, tenant)

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": user.email,
            "password": "WrongPassword123!",
        },
    )

    assert response.status_code == 401


def test_select_tenant_returns_session(
    client,
    db_session,
):
    user = create_user(db_session)
    tenant = create_tenant(db_session)
    add_membership(db_session, user, tenant)

    selection_token = create_tenant_selection(
        db_session,
        user.id,
    )

    response = client.post(
        "/api/v1/auth/select-tenant",
        json={
            "selection_token": selection_token,
            "tenant_id": str(tenant.id),
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["access_token"]
    assert data["refresh_token"]
    assert data["token_type"] == "bearer"


def test_select_tenant_without_membership_returns_forbidden(
    client,
    db_session,
):
    user = create_user(db_session)
    tenant = create_tenant(db_session)

    selection_token = create_tenant_selection(
        db_session,
        user.id,
    )

    response = client.post(
        "/api/v1/auth/select-tenant",
        json={
            "selection_token": selection_token,
            "tenant_id": str(tenant.id),
        },
    )

    assert response.status_code == 403


def test_select_tenant_with_expired_token_returns_unauthorized(
    client,
    db_session,
):
    user = create_user(db_session)
    tenant = create_tenant(db_session)
    add_membership(db_session, user, tenant)

    selection_token = create_tenant_selection(
        db_session,
        user.id,
    )

    response = client.post(
        "/api/v1/auth/select-tenant",
        json={
            "selection_token": selection_token,
            "tenant_id": str(tenant.id),
        },
    )

    assert response.status_code == 401


def test_select_tenant_with_access_token_returns_unauthorized(
    client,
    db_session,
):
    from datetime import UTC, datetime, timedelta
from uuid import uuid4

from app.core.security import create_tenant_selection_token
from app.models.tenant_selection_token import TenantSelectionToken


def test_select_tenant_with_expired_token_returns_unauthorized(
    client,
    db_session,
):
    user = create_user(db_session)
    tenant = create_tenant(db_session)
    add_membership(db_session, user, tenant)

    jti = str(uuid4())
    expired_at = datetime.now(UTC) - timedelta(minutes=1)

    selection_token = create_tenant_selection_token(
        subject=str(user.id),
        expires_delta=timedelta(minutes=-1),
        jti=jti,
    )

    db_session.add(
        TenantSelectionToken(
            user_id=user.id,
            jti=jti,
            expires_at=expired_at,
        )
    )
    db_session.commit()

    response = client.post(
        "/api/v1/auth/select-tenant",
        json={
            "selection_token": selection_token,
            "tenant_id": str(tenant.id),
        },
    )

    assert response.status_code == 401


def test_platform_login_remains_unchanged(
    client,
    db_session,
):
    user = create_user(db_session)

    db_session.add(
        PlatformAdmin(user_id=user.id)
    )
    db_session.flush()

    response = client.post(
        "/api/v1/auth/platform/login",
        json={
            "email": user.email,
            "password": "StrongPassword123!",
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["access_token"]
    assert data["refresh_token"]
    assert data["token_type"] == "bearer"
