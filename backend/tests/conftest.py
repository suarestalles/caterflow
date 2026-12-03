from collections.abc import Generator
from itertools import count
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

from app.api.v1.deps import (
    AuthContext,
    get_auth_context,
    get_current_tenant_db,
)
from app.core.config import settings
from app.core.permissions import PermissionCode
from app.db.base import Base
from app.db.tenant_session import TenantSession
from app.main import app
from app.models.membership import Membership
from app.models.membership_role import MembershipRole
from app.models.permission import Permission
from app.models.role import Role
from app.models.role_permission import RolePermission
from app.models.tenant import Tenant
from app.models.user import User


@pytest.fixture(scope="session")
def test_engine():
    """Create an engine exclusively for the test database."""
    if not settings.test_database_url:
        pytest.fail("TEST_DATABASE_URL must be configured.")

    database_url = make_url(settings.test_database_url)

    if database_url.database != "caterflow_test":
        pytest.fail(
            "Tests can only run against the 'caterflow_test' database. "
            f"Configured database: {database_url.database!r}"
        )

    engine = create_engine(
        settings.test_database_url,
        pool_pre_ping=True,
    )

    Base.metadata.create_all(bind=engine)

    yield engine

    engine.dispose()


@pytest.fixture
def db_session(test_engine):
    """Provide a test session isolated by an external transaction."""
    connection = test_engine.connect()
    transaction = connection.begin()

    session = Session(
        bind=connection,
        join_transaction_mode="create_savepoint",
    )

    try:
        yield session
    finally:
        session.close()
        transaction.rollback()
        connection.close()


@pytest.fixture
def user_factory(db_session):
    """Create users for tests."""
    sequence = count(1)

    def factory(
        full_name="Test User",
        email=None,
        is_active=True,
        password_hash="test-password-hash",
    ):
        index = next(sequence)

        user = User(
            full_name=full_name,
            email=email or f"user{index}@example.com",
            password_hash=password_hash,
            is_active=is_active,
        )

        db_session.add(user)
        db_session.flush()

        return user

    return factory


@pytest.fixture
def tenant_factory(db_session):
    """Create tenants with the default system roles."""
    sequence = count(1)

    def factory(
        name=None,
        is_active=True,
    ):
        index = next(sequence)

        tenant = Tenant(
            name=name or f"Test Tenant {index}",
            is_active=is_active,
        )

        db_session.add(tenant)
        db_session.flush()

        default_roles = [
            ("Owner", "Tenant owner"),
            ("Admin", "Tenant administrator"),
            ("Manager", "Tenant manager"),
            ("Member", "Tenant member"),
        ]

        for role_name, description in default_roles:
            db_session.add(
                Role(
                    tenant_id=tenant.id,
                    name=role_name,
                    description=description,
                    is_system=True,
                )
            )

        db_session.flush()

        return tenant

    return factory


@pytest.fixture
def membership_factory(db_session):
    """Create tenant memberships for tests."""

    def factory(
        tenant,
        user,
    ):
        membership = Membership(
            tenant_id=tenant.id,
            user_id=user.id,
        )

        db_session.add(membership)
        db_session.flush()

        return membership

    return factory


@pytest.fixture
def api_client_factory(
    db_session,
    tenant_factory,
    user_factory,
    membership_factory,
) -> Generator:
    def create(
        permission_codes: list[PermissionCode] | None = None,
    ) -> tuple[TestClient, Tenant, User]:
        tenant = tenant_factory()
        user = user_factory()
        membership = membership_factory(tenant, user)

        role = Role(
            tenant_id=tenant.id,
            name="API Test Role",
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

        for permission_code in permission_codes or []:
            code = permission_code.value

            permission = db_session.scalar(select(Permission).where(Permission.code == code))

            if permission is None:
                permission = Permission(
                    code=code,
                    description=f"Test permission: {code}",
                )
                db_session.add(permission)
                db_session.flush()

            db_session.add(
                RolePermission(
                    tenant_id=tenant.id,
                    role_id=role.id,
                    permission_id=permission.id,
                )
            )

        db_session.flush()

        def override_auth_context() -> AuthContext:
            return AuthContext(
                user=user,
                tenant_id=tenant.id,
                session_id=uuid4(),
            )

        def override_tenant_db():
            tenant_db = TenantSession(
                bind=db_session.connection(),
                join_transaction_mode="create_savepoint",
                tenant_id=tenant.id,
            )

            try:
                yield tenant_db
            finally:
                tenant_db.close()

        app.dependency_overrides[get_auth_context] = override_auth_context
        app.dependency_overrides[get_current_tenant_db] = override_tenant_db

        return TestClient(app), tenant, user

    yield create

    app.dependency_overrides.clear()
