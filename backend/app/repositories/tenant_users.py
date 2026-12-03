from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models.membership import Membership
from app.models.membership_role import MembershipRole
from app.models.role import Role
from app.models.user import User


def list_members(
    db: Session,
    *,
    offset: int,
    limit: int,
    search: str | None = None,
):
    statement = (
        select(Membership, User, Role)
        .join(User, User.id == Membership.user_id)
        .join(
            MembershipRole,
            (MembershipRole.membership_id == Membership.id)
            & (MembershipRole.tenant_id == Membership.tenant_id),
        )
        .join(
            Role,
            (Role.id == MembershipRole.role_id) & (Role.tenant_id == Membership.tenant_id),
        )
    )

    if search:
        term = f"%{search.strip()}%"
        statement = statement.where(
            or_(
                User.full_name.ilike(term),
                User.email.ilike(term),
                Role.name.ilike(term),
            )
        )

    total = (
        db.scalar(
            select(func.count(func.distinct(Membership.id)))
            .select_from(Membership)
            .join(User, User.id == Membership.user_id)
            .join(
                MembershipRole,
                (MembershipRole.membership_id == Membership.id)
                & (MembershipRole.tenant_id == Membership.tenant_id),
            )
            .join(
                Role,
                (Role.id == MembershipRole.role_id) & (Role.tenant_id == Membership.tenant_id),
            )
            .where(
                Membership.tenant_id == db.tenant_id,
                *(
                    [
                        or_(
                            User.full_name.ilike(f"%{search.strip()}%"),
                            User.email.ilike(f"%{search.strip()}%"),
                            Role.name.ilike(f"%{search.strip()}%"),
                        )
                    ]
                    if search
                    else []
                ),
            )
        )
        or 0
    )

    rows = db.execute(
        statement.where(Membership.tenant_id == db.tenant_id)
        .order_by(User.full_name.asc())
        .offset(offset)
        .limit(limit)
    ).all()

    return rows, total


def get_membership(
    db: Session,
    membership_id: UUID,
) -> Membership | None:
    return db.scalar(
        select(Membership).where(
            Membership.id == membership_id,
            Membership.tenant_id == db.tenant_id,
        )
    )


def get_membership_details(
    db: Session,
    membership_id: UUID,
):
    statement = (
        select(Membership, User, Role)
        .join(User, User.id == Membership.user_id)
        .join(
            MembershipRole,
            (MembershipRole.membership_id == Membership.id)
            & (MembershipRole.tenant_id == Membership.tenant_id),
        )
        .join(
            Role,
            (Role.id == MembershipRole.role_id) & (Role.tenant_id == Membership.tenant_id),
        )
        .where(
            Membership.id == membership_id,
            Membership.tenant_id == db.tenant_id,
        )
    )

    return db.execute(statement).first()


def get_membership_role(
    db: Session,
    membership_id: UUID,
):
    statement = (
        select(MembershipRole, Role)
        .join(
            Role,
            (Role.id == MembershipRole.role_id) & (Role.tenant_id == MembershipRole.tenant_id),
        )
        .where(
            MembershipRole.membership_id == membership_id,
            MembershipRole.tenant_id == db.tenant_id,
        )
    )

    return db.execute(statement).first()


def get_user_membership_role(
    db: Session,
    user_id: UUID,
):
    statement = (
        select(Membership, Role)
        .join(
            MembershipRole,
            (MembershipRole.membership_id == Membership.id)
            & (MembershipRole.tenant_id == Membership.tenant_id),
        )
        .join(
            Role,
            (Role.id == MembershipRole.role_id) & (Role.tenant_id == MembershipRole.tenant_id),
        )
        .where(
            Membership.user_id == user_id,
            Membership.tenant_id == db.tenant_id,
        )
    )

    return db.execute(statement).first()


def get_role(
    db: Session,
    role_id: UUID,
) -> Role | None:
    return db.scalar(
        select(Role).where(
            Role.id == role_id,
            Role.tenant_id == db.tenant_id,
        )
    )


def count_other_owners(
    db: Session,
    excluded_membership_id: UUID,
) -> int:
    statement = (
        select(func.count(func.distinct(MembershipRole.membership_id)))
        .join(
            Role,
            (Role.id == MembershipRole.role_id) & (Role.tenant_id == MembershipRole.tenant_id),
        )
        .where(
            MembershipRole.tenant_id == db.tenant_id,
            Role.name == "Owner",
            MembershipRole.membership_id != excluded_membership_id,
        )
    )

    return db.scalar(statement) or 0


def get_user_by_email(
    db: Session,
    email: str,
) -> User | None:
    return db.scalar(select(User).where(func.lower(User.email) == email.strip().lower()))


def get_membership_by_user(
    db: Session,
    user_id: UUID,
) -> Membership | None:
    return db.scalar(
        select(Membership).where(
            Membership.user_id == user_id,
            Membership.tenant_id == db.tenant_id,
        )
    )
