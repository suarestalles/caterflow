from uuid import UUID

from sqlalchemy import func, select

from app.db.tenant_session import TenantSession
from app.models.membership import Membership
from app.models.membership_role import MembershipRole
from app.models.permission import Permission
from app.models.role import Role
from app.models.role_permission import RolePermission


def list_roles(db: TenantSession) -> list[Role]:
    return db.scalars(select(Role).where(Role.tenant_id == db.tenant_id).order_by(Role.name)).all()


def get_role(
    db: TenantSession,
    role_id: UUID,
) -> Role | None:
    return db.scalar(
        select(Role).where(
            Role.id == role_id,
            Role.tenant_id == db.tenant_id,
        )
    )


def get_role_by_name(
    db: TenantSession,
    name: str,
    *,
    exclude_role_id: UUID | None = None,
) -> Role | None:
    statement = select(Role).where(
        Role.tenant_id == db.tenant_id,
        func.lower(Role.name) == name.strip().lower(),
    )

    if exclude_role_id is not None:
        statement = statement.where(Role.id != exclude_role_id)

    return db.scalar(statement)


def get_actor_roles(
    db: TenantSession,
    user_id: UUID,
) -> list[Role]:
    statement = (
        select(Role)
        .join(
            MembershipRole,
            (MembershipRole.role_id == Role.id) & (MembershipRole.tenant_id == Role.tenant_id),
        )
        .join(
            Membership,
            (Membership.id == MembershipRole.membership_id)
            & (Membership.tenant_id == MembershipRole.tenant_id),
        )
        .where(
            Membership.user_id == user_id,
            Membership.tenant_id == db.tenant_id,
            Role.tenant_id == db.tenant_id,
        )
        .order_by(Role.name)
    )

    return db.scalars(statement).all()


def count_role_memberships(
    db: TenantSession,
    role_id: UUID,
) -> int:
    statement = (
        select(func.count())
        .select_from(MembershipRole)
        .where(
            MembershipRole.role_id == role_id,
            MembershipRole.tenant_id == db.tenant_id,
        )
    )

    return db.scalar(statement) or 0


def create_role(
    db: TenantSession,
    *,
    name: str,
    description: str | None,
) -> Role:
    role = Role(
        tenant_id=db.tenant_id,
        name=name,
        description=description,
        is_system=False,
    )

    db.add(role)
    db.flush()

    return role


def list_permissions(
    db: TenantSession,
) -> list[Permission]:
    return db.scalars(select(Permission).order_by(Permission.code)).all()


def list_role_permission_ids(
    db: TenantSession,
    role_id: UUID,
) -> set[UUID]:
    return set(
        db.scalars(
            select(RolePermission.permission_id).where(
                RolePermission.role_id == role_id,
                RolePermission.tenant_id == db.tenant_id,
            )
        ).all()
    )


def get_permissions_by_codes(
    db: TenantSession,
    codes: list[str],
) -> list[Permission]:
    if not codes:
        return []

    return db.scalars(select(Permission).where(Permission.code.in_(codes))).all()


def replace_role_permissions(
    db: TenantSession,
    *,
    role_id: UUID,
    permission_ids: list[UUID],
) -> None:
    existing = db.scalars(
        select(RolePermission).where(
            RolePermission.role_id == role_id,
            RolePermission.tenant_id == db.tenant_id,
        )
    ).all()

    for assignment in existing:
        db.delete(assignment)

    for permission_id in permission_ids:
        db.add(
            RolePermission(
                tenant_id=db.tenant_id,
                role_id=role_id,
                permission_id=permission_id,
            )
        )

    db.flush()
