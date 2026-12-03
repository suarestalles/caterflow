from uuid import UUID

from sqlalchemy.orm import Session

from app.db.tenant_session import TenantSession
from app.models.tenant import Tenant
from app.repositories import platform_tenants as repository
from app.services.permissions import (
    sync_owner_role_permissions,
    sync_permission_catalog,
)
from app.services.roles import provision_default_roles


class PlatformTenantNotFoundError(Exception):
    pass


def list_tenants(
    db: Session,
    *,
    offset: int = 0,
    limit: int = 20,
    search: str | None = None,
    is_active: bool | None = None,
) -> tuple[list[Tenant], int]:
    return repository.list_tenants(
        db,
        offset=offset,
        limit=limit,
        search=search,
        is_active=is_active,
    )


def get_tenant(db: Session, tenant_id: UUID) -> Tenant:
    tenant = repository.get_tenant(db, tenant_id)

    if tenant is None:
        raise PlatformTenantNotFoundError

    return tenant


def create_tenant(db: Session, *, name: str) -> Tenant:
    try:
        # Create the tenant first to obtain its ID.
        tenant = repository.create_tenant(db, name=name)

        # Ensure the global permission catalog is up to date.
        sync_permission_catalog(db)

        # Provision the tenant's default roles.
        with TenantSession(
            bind=db.connection(),
            join_transaction_mode="create_savepoint",
            tenant_id=tenant.id,
        ) as tenant_db:
            provision_default_roles(
                db=tenant_db,
                tenant_id=tenant.id,
            )

            # Commit only the nested savepoint.
            tenant_db.commit()

        # Grant every catalog permission to the newly created Owner role.
        sync_owner_role_permissions(db)

        # Persist everything in one transaction.
        db.commit()
        db.refresh(tenant)

        return tenant

    except Exception:
        db.rollback()
        raise


def update_tenant(
    db: Session,
    *,
    tenant_id: UUID,
    data: dict,
) -> Tenant:
    tenant = get_tenant(db, tenant_id)

    try:
        for field, value in data.items():
            setattr(tenant, field, value)

        db.commit()
        db.refresh(tenant)
        return tenant
    except Exception:
        db.rollback()
        raise


def set_tenant_active(
    db: Session,
    *,
    tenant_id: UUID,
    is_active: bool,
) -> Tenant:
    tenant = get_tenant(db, tenant_id)

    try:
        tenant.is_active = is_active
        db.commit()
        db.refresh(tenant)
        return tenant
    except Exception:
        db.rollback()
        raise
