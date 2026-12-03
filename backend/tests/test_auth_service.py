from datetime import timedelta
from uuid import UUID

import pytest

from app.core.security import (
    create_access_token,
    create_tenant_selection_token,
    decode_access_token,
    hash_password,
)
from app.models.membership import Membership
from app.models.platform_admin import PlatformAdmin
from app.models.refresh_token import RefreshToken
from app.models.tenant import Tenant
from app.models.user import User
from app.services.auth import (
    InvalidCredentialsError,
    InvalidTenantSelectionTokenError,
    PlatformAccessDeniedError,
    TenantAccessDeniedError,
    create_tenant_selection,
    get_tenants_for_login,
    login_platform,
    login_tenant,
    select_tenant,
    switch_tenant,
)
from app.services.refresh_tokens import create_session_tokens


def create_user(db_session, email="admin2@caterflow.com", active=True):
    user = User(
        full_name="Test Administrator",
        email=email,
        password_hash=hash_password("StrongPassword123!"),
        is_active=active,
    )
    db_session.add(user)
    db_session.flush()
    return user


def create_tenant(db_session, name="Test Tenant"):
    tenant = Tenant(name=name)
    db_session.add(tenant)
    db_session.flush()
    return tenant


def test_login_tenant_success(db_session):
    user = create_user(db_session)
    tenant = create_tenant(db_session)

    membership = Membership(
        user_id=user.id,
        tenant_id=tenant.id,
    )
    db_session.add(membership)
    db_session.flush()

    token = login_tenant(
        db_session,
        "admin2@caterflow.com",
        "StrongPassword123!",
        tenant.id,
    )

    payload = decode_access_token(token)

    assert payload["sub"] == str(user.id)
    assert payload["tenant_id"] == str(tenant.id)
    assert payload["type"] == "access"


def test_login_tenant_invalid_password(db_session):
    user = create_user(db_session)
    tenant = create_tenant(db_session)

    db_session.add(
        Membership(
            user_id=user.id,
            tenant_id=tenant.id,
        )
    )
    db_session.flush()

    with pytest.raises(InvalidCredentialsError):
        login_tenant(
            db_session,
            "admin2@caterflow.com",
            "WrongPassword123!",
            tenant.id,
        )


def test_login_tenant_without_membership(db_session):
    create_user(db_session)
    tenant = create_tenant(db_session)

    with pytest.raises(TenantAccessDeniedError):
        login_tenant(
            db_session,
            "admin2@caterflow.com",
            "StrongPassword123!",
            tenant.id,
        )


def test_login_platform_success(db_session):
    user = create_user(db_session)

    db_session.add(PlatformAdmin(user_id=user.id))
    db_session.flush()

    authenticated_user_id = login_platform(
        db_session,
        "admin2@caterflow.com",
        "StrongPassword123!",
    )

    assert authenticated_user_id == user.id


def test_login_platform_without_admin_access(db_session):
    create_user(db_session)

    with pytest.raises(PlatformAccessDeniedError):
        login_platform(
            db_session,
            "admin2@caterflow.com",
            "StrongPassword123!",
        )


def test_login_platform_revoked_admin(db_session):
    user = create_user(db_session)

    db_session.add(
        PlatformAdmin(
            user_id=user.id,
            revoked_at=None,
        )
    )
    db_session.flush()

    platform_admin = db_session.query(PlatformAdmin).filter_by(user_id=user.id).one()

    from datetime import UTC, datetime

    platform_admin.revoked_at = datetime.now(UTC)
    db_session.flush()

    with pytest.raises(PlatformAccessDeniedError):
        login_platform(
            db_session,
            "admin2@caterflow.com",
            "StrongPassword123!",
        )


def test_login_platform_invalid_password(db_session):
    user = create_user(db_session)

    db_session.add(PlatformAdmin(user_id=user.id))
    db_session.flush()

    with pytest.raises(InvalidCredentialsError):
        login_platform(
            db_session,
            "admin2@caterflow.com",
            "WrongPassword123!",
        )


def test_get_tenants_for_login_returns_all_active_tenants(db_session):
    user = create_user(db_session)

    tenant_a = create_tenant(db_session, "ALUA Catering")
    tenant_b = create_tenant(db_session, "Test Catering")

    db_session.add_all(
        [
            Membership(user_id=user.id, tenant_id=tenant_a.id),
            Membership(user_id=user.id, tenant_id=tenant_b.id),
        ]
    )
    db_session.flush()

    authenticated_user, tenants = get_tenants_for_login(
        db_session,
        "admin2@caterflow.com",
        "StrongPassword123!",
    )

    assert authenticated_user.id == user.id
    assert {tenant.id for tenant in tenants} == {
        tenant_a.id,
        tenant_b.id,
    }


def test_get_tenants_for_login_excludes_inactive_tenants(db_session):
    user = create_user(db_session)

    active_tenant = create_tenant(db_session, "Active Tenant")
    inactive_tenant = create_tenant(db_session, "Inactive Tenant")
    inactive_tenant.is_active = False

    db_session.add_all(
        [
            Membership(user_id=user.id, tenant_id=active_tenant.id),
            Membership(user_id=user.id, tenant_id=inactive_tenant.id),
        ]
    )
    db_session.flush()

    _, tenants = get_tenants_for_login(
        db_session,
        "admin2@caterflow.com",
        "StrongPassword123!",
    )

    assert len(tenants) == 1
    assert tenants[0].id == active_tenant.id


def test_get_tenants_for_login_without_active_tenants(db_session):
    create_user(db_session)

    with pytest.raises(TenantAccessDeniedError):
        get_tenants_for_login(
            db_session,
            "admin2@caterflow.com",
            "StrongPassword123!",
        )


def test_get_tenants_for_login_invalid_password(db_session):
    create_user(db_session)

    with pytest.raises(InvalidCredentialsError):
        get_tenants_for_login(
            db_session,
            "admin2@caterflow.com",
            "WrongPassword123!",
        )


def test_select_tenant_success(db_session):
    user = create_user(db_session)
    tenant = create_tenant(db_session)

    db_session.add(
        Membership(
            user_id=user.id,
            tenant_id=tenant.id,
        )
    )
    db_session.flush()

    selection_token = create_tenant_selection(db_session, user.id)

    selected_user_id = select_tenant(
        db_session,
        selection_token,
        tenant.id,
    )

    assert selected_user_id == user.id


def test_select_tenant_without_membership(db_session):
    user = create_user(db_session)
    tenant = create_tenant(db_session)

    selection_token = create_tenant_selection_token(
        subject=str(user.id),
    )

    with pytest.raises(TenantAccessDeniedError):
        select_tenant(
            db_session,
            selection_token,
            tenant.id,
        )


def test_select_tenant_rejects_inactive_tenant(db_session):
    user = create_user(db_session)
    tenant = create_tenant(db_session)

    db_session.add(
        Membership(
            user_id=user.id,
            tenant_id=tenant.id,
        )
    )
    tenant.is_active = False
    db_session.flush()

    selection_token = create_tenant_selection_token(
        subject=str(user.id),
    )

    with pytest.raises(TenantAccessDeniedError):
        select_tenant(
            db_session,
            selection_token,
            tenant.id,
        )


def test_select_tenant_rejects_expired_selection_token(db_session):
    user = create_user(db_session)
    tenant = create_tenant(db_session)

    db_session.add(
        Membership(
            user_id=user.id,
            tenant_id=tenant.id,
        )
    )
    db_session.flush()

    expired_token = create_tenant_selection_token(
        subject=str(user.id),
        expires_delta=timedelta(seconds=-1),
    )

    with pytest.raises(InvalidTenantSelectionTokenError):
        select_tenant(
            db_session,
            expired_token,
            tenant.id,
        )


def test_select_tenant_rejects_access_token(db_session):
    user = create_user(db_session)
    tenant = create_tenant(db_session)

    db_session.add(
        Membership(
            user_id=user.id,
            tenant_id=tenant.id,
        )
    )
    db_session.flush()

    access_token = create_access_token(
        subject=str(user.id),
        tenant_id=str(tenant.id),
    )

    with pytest.raises(InvalidTenantSelectionTokenError):
        select_tenant(
            db_session,
            access_token,
            tenant.id,
        )


def test_select_tenant_rejects_inactive_user(db_session):
    user = create_user(db_session)
    tenant = create_tenant(db_session)

    db_session.add(
        Membership(
            user_id=user.id,
            tenant_id=tenant.id,
        )
    )
    db_session.flush()

    selection_token = create_tenant_selection_token(
        subject=str(user.id),
    )

    user.is_active = False
    db_session.flush()

    with pytest.raises(InvalidTenantSelectionTokenError):
        select_tenant(
            db_session,
            selection_token,
            tenant.id,
        )


def test_select_tenant_rejects_reused_selection_token(
    db_session,
    user_factory,
    tenant_factory,
    membership_factory,
):
    from app.services.auth import (
        InvalidTenantSelectionTokenError,
        create_tenant_selection,
        select_tenant,
    )

    user = user_factory()
    tenant = tenant_factory()
    membership_factory(tenant=tenant, user=user)

    selection_token = create_tenant_selection(
        db_session,
        user.id,
    )

    returned_user_id = select_tenant(
        db_session,
        selection_token,
        tenant.id,
    )

    assert returned_user_id == user.id

    with pytest.raises(InvalidTenantSelectionTokenError):
        select_tenant(
            db_session,
            selection_token,
            tenant.id,
        )


def test_switch_tenant_success(
    db_session,
    user_factory,
    tenant_factory,
    membership_factory,
):
    user = user_factory()
    current_tenant = tenant_factory()
    new_tenant = tenant_factory()

    membership_factory(user=user, tenant=current_tenant)
    membership_factory(user=user, tenant=new_tenant)

    old_access_token, _ = create_session_tokens(
        db=db_session,
        user_id=user.id,
        tenant_id=current_tenant.id,
    )

    old_session_id = UUID(decode_access_token(old_access_token)["sid"])

    access_token, refresh_token = switch_tenant(
        db=db_session,
        user_id=user.id,
        current_tenant_id=current_tenant.id,
        current_session_id=old_session_id,
        new_tenant_id=new_tenant.id,
    )

    payload = decode_access_token(access_token)

    assert payload["sub"] == str(user.id)
    assert payload["tenant_id"] == str(new_tenant.id)
    assert payload["sid"] != str(old_session_id)
    assert refresh_token


def test_switch_tenant_rejects_unassociated_tenant(
    db_session,
    user_factory,
    tenant_factory,
    membership_factory,
):
    user = user_factory()
    current_tenant = tenant_factory()
    unauthorized_tenant = tenant_factory()

    membership_factory(user=user, tenant=current_tenant)

    old_access_token, _ = create_session_tokens(
        db=db_session,
        user_id=user.id,
        tenant_id=current_tenant.id,
    )

    old_session_id = UUID(decode_access_token(old_access_token)["sid"])

    with pytest.raises(TenantAccessDeniedError):
        switch_tenant(
            db=db_session,
            user_id=user.id,
            current_tenant_id=current_tenant.id,
            current_session_id=old_session_id,
            new_tenant_id=unauthorized_tenant.id,
        )

    # A sessão original deve continuar ativa.
    assert (
        db_session.query(RefreshToken)
        .filter(
            RefreshToken.family_id == old_session_id,
            RefreshToken.revoked_at.is_(None),
        )
        .first()
        is not None
    )
