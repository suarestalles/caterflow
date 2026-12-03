
from sqlalchemy import select

from app.core.permissions import PermissionCode
from app.models.membership import Membership
from app.models.membership_role import MembershipRole
from app.models.role import Role
from app.models.tenant import Tenant


ROLE_PERMISSIONS = [
    PermissionCode.ROLES_READ,
    PermissionCode.ROLES_CREATE,
    PermissionCode.ROLES_UPDATE,
    PermissionCode.ROLES_DELETE,
    PermissionCode.ROLES_PERMISSIONS_VIEW,
    PermissionCode.ROLES_PERMISSIONS_MANAGE,
]


def create_owner_api_client(api_client_factory, db_session):
    client, tenant, user = api_client_factory(ROLE_PERMISSIONS)

    membership = db_session.scalar(
        select(Membership).where(
            Membership.tenant_id == tenant.id,
            Membership.user_id == user.id,
        )
    )

    owner_role = db_session.scalar(
        select(Role).where(
            Role.tenant_id == tenant.id,
            Role.name == "Owner",
        )
    )

    db_session.add(
        MembershipRole(
            tenant_id=tenant.id,
            membership_id=membership.id,
            role_id=owner_role.id,
        )
    )
    db_session.flush()

    return client, tenant, user, membership


def test_create_custom_role_api(api_client_factory, db_session):
    client, _, _, _ = create_owner_api_client(api_client_factory, db_session)

    with client:
        response = client.post(
            "/api/v1/roles/",
            json={
                "name": "Kitchen Supervisor",
                "description": "Manages kitchen operations.",
            },
        )

    assert response.status_code == 201

    data = response.json()

    assert data["name"] == "Kitchen Supervisor"
    assert data["description"] == "Manages kitchen operations."
    assert data["is_system"] is False
    assert data["id"] is not None


def test_create_custom_role_api_without_owner_returns_403(api_client_factory):
    client, _, _ = api_client_factory(ROLE_PERMISSIONS)

    with client:
        response = client.post(
            "/api/v1/roles/",
            json={"name": "Kitchen Supervisor"},
        )

    assert response.status_code == 403


def test_create_custom_role_api_rejects_reserved_name(
    api_client_factory,
    db_session,
):
    client, _, _, _ = create_owner_api_client(api_client_factory, db_session)

    with client:
        response = client.post(
            "/api/v1/roles/",
            json={"name": "Owner"},
        )

    assert response.status_code == 422


def test_create_custom_role_api_rejects_duplicate_name(
    api_client_factory,
    db_session,
):
    client, _, _, _ = create_owner_api_client(api_client_factory, db_session)

    with client:
        first_response = client.post(
            "/api/v1/roles/",
            json={"name": "Kitchen Supervisor"},
        )
        second_response = client.post(
            "/api/v1/roles/",
            json={"name": "kitchen supervisor"},
        )

    assert first_response.status_code == 201
    assert second_response.status_code == 409


def test_list_roles_api_returns_only_tenant_roles(
    api_client_factory,
    db_session,
):
    client, tenant, _, _ = create_owner_api_client(api_client_factory, db_session)

    other_tenant_role = Role(
        tenant_id=tenant.id,
        name="Tenant Local Role",
        is_system=False,
    )
    db_session.add(other_tenant_role)
    db_session.flush()

    with client:
        response = client.get("/api/v1/roles/")

    assert response.status_code == 200

    names = {role["name"] for role in response.json()}

    assert "Owner" in names
    assert "API Test Role" in names
    assert "Tenant Local Role" in names


def test_update_custom_role_api(api_client_factory, db_session):
    client, tenant, _, _ = create_owner_api_client(api_client_factory, db_session)

    role = Role(
        tenant_id=tenant.id,
        name="Kitchen Assistant",
        description="Original description.",
        is_system=False,
    )
    db_session.add(role)
    db_session.flush()

    with client:
        response = client.patch(
            f"/api/v1/roles/{role.id}",
            json={
                "name": "Kitchen Supervisor",
                "description": "Updated description.",
            },
        )

    assert response.status_code == 200

    data = response.json()

    assert data["name"] == "Kitchen Supervisor"
    assert data["description"] == "Updated description."


def test_update_custom_role_api_can_clear_description(
    api_client_factory,
    db_session,
):
    client, tenant, _, _ = create_owner_api_client(api_client_factory, db_session)

    role = Role(
        tenant_id=tenant.id,
        name="Kitchen Assistant",
        description="Original description.",
        is_system=False,
    )
    db_session.add(role)
    db_session.flush()

    with client:
        response = client.patch(
            f"/api/v1/roles/{role.id}",
            json={"description": None},
        )

    assert response.status_code == 200
    assert response.json()["description"] is None


def test_update_system_role_api_returns_403(
    api_client_factory,
    db_session,
):
    client, tenant, _, _ = create_owner_api_client(api_client_factory, db_session)

    owner_role = db_session.scalar(
        select(Role).where(
            Role.tenant_id == tenant.id,
            Role.name == "Owner",
        )
    )

    with client:
        response = client.patch(
            f"/api/v1/roles/{owner_role.id}",
            json={"name": "Company Owner"},
        )

    assert response.status_code == 403


def test_update_custom_role_api_rejects_duplicate_name(
    api_client_factory,
    db_session,
):
    client, tenant, _, _ = create_owner_api_client(api_client_factory, db_session)

    first_role = Role(
        tenant_id=tenant.id,
        name="Kitchen Assistant",
        is_system=False,
    )
    second_role = Role(
        tenant_id=tenant.id,
        name="Kitchen Supervisor",
        is_system=False,
    )
    db_session.add_all([first_role, second_role])
    db_session.flush()

    with client:
        response = client.patch(
            f"/api/v1/roles/{second_role.id}",
            json={"name": "Kitchen Assistant"},
        )

    assert response.status_code == 409


def test_update_role_from_another_tenant_returns_404(
    api_client_factory,
    db_session,
):
    client, _, _, _ = create_owner_api_client(api_client_factory, db_session)

    other_tenant = Tenant(name="Other Role Tenant")
    db_session.add(other_tenant)
    db_session.flush()

    role = Role(
        tenant_id=other_tenant.id,
        name="External Role",
        is_system=False,
    )
    db_session.add(role)
    db_session.flush()

    with client:
        response = client.patch(
            f"/api/v1/roles/{role.id}",
            json={"name": "Updated External Role"},
        )

    assert response.status_code == 404


def test_delete_custom_role_api(api_client_factory, db_session):
    client, tenant, _, _ = create_owner_api_client(api_client_factory, db_session)

    role = Role(
        tenant_id=tenant.id,
        name="Temporary Role",
        is_system=False,
    )
    db_session.add(role)
    db_session.flush()

    role_id = role.id

    with client:
        response = client.delete(f"/api/v1/roles/{role_id}")

    assert response.status_code == 204
    assert response.content == b""

    persisted_role = db_session.scalar(
        select(Role).where(Role.id == role_id)
    )
    assert persisted_role is None


def test_delete_custom_role_in_use_returns_409(
    api_client_factory,
    db_session,
):
    client, tenant, _, membership = create_owner_api_client(
        api_client_factory,
        db_session,
    )

    role = Role(
        tenant_id=tenant.id,
        name="Assigned Role",
        is_system=False,
    )
    db_session.add(role)
    db_session.flush()

    db_session.add(
        MembershipRole(
            tenant_id=tenant.id,
            membership_id=membership.id,
            role_id=role.id,
        )
    )
    db_session.flush()

    with client:
        response = client.delete(f"/api/v1/roles/{role.id}")

    assert response.status_code == 409


def test_delete_system_role_returns_403(
    api_client_factory,
    db_session,
):
    client, tenant, _, _ = create_owner_api_client(api_client_factory, db_session)

    owner_role = db_session.scalar(
        select(Role).where(
            Role.tenant_id == tenant.id,
            Role.name == "Owner",
        )
    )

    with client:
        response = client.delete(f"/api/v1/roles/{owner_role.id}")

    assert response.status_code == 403


def test_delete_role_from_another_tenant_returns_404(
    api_client_factory,
    db_session,
):
    client, _, _, _ = create_owner_api_client(api_client_factory, db_session)

    other_tenant = Tenant(name="Another Role Tenant")
    db_session.add(other_tenant)
    db_session.flush()

    role = Role(
        tenant_id=other_tenant.id,
        name="External Role",
        is_system=False,
    )
    db_session.add(role)
    db_session.flush()

    with client:
        response = client.delete(f"/api/v1/roles/{role.id}")

    assert response.status_code == 404


def test_role_permissions_api_requires_owner(
    api_client_factory,
    db_session,
):
    client, tenant, _ = api_client_factory(ROLE_PERMISSIONS)

    role = Role(
        tenant_id=tenant.id,
        name="Permissions Test Role",
        is_system=False,
    )
    db_session.add(role)
    db_session.flush()

    with client:
        response = client.get(
            f"/api/v1/roles/{role.id}/permissions"
        )

    assert response.status_code == 403
