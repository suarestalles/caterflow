import secrets
from datetime import UTC, datetime, timedelta
from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.membership import Membership
from app.models.membership_role import MembershipRole
from app.models.security_audit_log import SecurityAuditAction
from app.models.user import User
from app.repositories import tenant_users as repository
from app.schemas.security_audit_log import SecurityAuditLogCreate
from app.services import security_audit_logs
from app.services.tenant_invitations import (
    create_tenant_invitation,
)

INVITATION_EXPIRES_IN = timedelta(hours=72)


class TenantUserNotFoundError(Exception):
    pass


class TenantUserConflictError(Exception):
    pass


class TenantUserValidationError(Exception):
    pass


def _response_data(row) -> dict:
    membership, user, role = row

    return {
        "id": membership.id,
        "user_id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "is_active": user.is_active,
        "role_id": role.id,
        "role_name": role.name,
        "joined_at": membership.created_at,
        "must_change_password": user.must_change_password,
    }


def list_tenant_users(
    db: Session,
    *,
    offset: int = 0,
    limit: int = 20,
    search: str | None = None,
):
    rows, total = repository.list_members(
        db,
        offset=offset,
        limit=limit,
        search=search,
    )

    return [_response_data(row) for row in rows], total


def _get_actor_role(
    db: Session,
    current_user_id: UUID,
):
    actor = repository.get_user_membership_role(
        db,
        current_user_id,
    )

    if actor is None:
        raise TenantUserValidationError("The authenticated user has no membership in this tenant.")

    return actor[1]


def _validate_owner_management(
    actor_role,
    target_role=None,
    new_role=None,
):
    involves_owner = (
        actor_role.name == "Owner"
        or (target_role is not None and target_role.name == "Owner")
        or (new_role is not None and new_role.name == "Owner")
    )

    if involves_owner and actor_role.name != "Owner":
        raise TenantUserValidationError("Only an Owner can manage Owner access.")


def create_invitation(
    db: Session,
    *,
    current_user_id: UUID,
    email: str,
    role_id: UUID,
):
    role = repository.get_role(db, role_id)

    if role is None:
        raise TenantUserNotFoundError("Role not found.")

    actor_role = _get_actor_role(db, current_user_id)

    _validate_owner_management(
        actor_role,
        new_role=role,
    )

    try:
        raw_token, _ = create_tenant_invitation(
            db=db,
            tenant_id=db.tenant_id,
            invited_by_user_id=current_user_id,
            email=email,
            role_id=role_id,
        )

        return {
            "email": email.strip().lower(),
            "invitation_token": raw_token,
            "expires_at": datetime.now(UTC) + INVITATION_EXPIRES_IN,
        }

    except Exception:
        db.rollback()
        raise


def update_member_role(
    db: Session,
    *,
    membership_id: UUID,
    role_id: UUID,
    current_user_id: UUID,
):
    membership = repository.get_membership(
        db,
        membership_id,
    )

    if membership is None:
        raise TenantUserNotFoundError("Membership not found.")

    new_role = repository.get_role(db, role_id)

    if new_role is None:
        raise TenantUserNotFoundError("Role not found.")

    current_assignment = repository.get_membership_role(
        db,
        membership_id,
    )

    if current_assignment is None:
        raise TenantUserNotFoundError("Membership role assignment not found.")

    assignment, current_role = current_assignment

    if assignment.role_id == role_id:
        row = repository.get_membership_details(
            db,
            membership_id,
        )
        return _response_data(row)

    actor_role = _get_actor_role(db, current_user_id)

    _validate_owner_management(
        actor_role,
        target_role=current_role,
        new_role=new_role,
    )

    if (
        membership.user_id == current_user_id
        and current_role.name == "Owner"
        and new_role.name != "Owner"
    ):
        raise TenantUserConflictError("An Owner cannot change their own role.")

    if (
        current_role.name == "Owner"
        and new_role.name != "Owner"
        and repository.count_other_owners(
            db,
            membership_id,
        )
        == 0
    ):
        raise TenantUserConflictError("The tenant must have at least one Owner.")

    try:
        assignment.role_id = new_role.id
        db.commit()

        row = repository.get_membership_details(
            db,
            membership_id,
        )

        return _response_data(row)

    except Exception:
        db.rollback()
        raise


def remove_member(
    db: Session,
    *,
    membership_id: UUID,
    current_user_id: UUID,
):
    membership = repository.get_membership(
        db,
        membership_id,
    )

    if membership is None:
        raise TenantUserNotFoundError("Membership not found.")

    current_assignment = repository.get_membership_role(
        db,
        membership_id,
    )

    if current_assignment is None:
        raise TenantUserNotFoundError("Membership role assignment not found.")

    _, current_role = current_assignment
    actor_role = _get_actor_role(db, current_user_id)

    _validate_owner_management(
        actor_role,
        target_role=current_role,
    )

    if membership.user_id == current_user_id and current_role.name == "Owner":
        raise TenantUserConflictError("An Owner cannot remove their own membership.")

    if (
        current_role.name == "Owner"
        and repository.count_other_owners(
            db,
            membership_id,
        )
        == 0
    ):
        raise TenantUserConflictError("The tenant must have at least one Owner.")

    try:
        db.delete(membership)
        db.commit()

    except Exception:
        db.rollback()
        raise


def create_tenant_user(
    db: Session,
    *,
    current_user_id: UUID,
    full_name: str | None,
    email: str,
    role_id: UUID,
):
    normalized_email = email.strip().lower()

    role = repository.get_role(db, role_id)

    if role is None:
        raise TenantUserNotFoundError("Role not found.")

    actor_role = _get_actor_role(db, current_user_id)

    _validate_owner_management(
        actor_role,
        new_role=role,
    )

    try:
        user = repository.get_user_by_email(
            db,
            normalized_email,
        )

        account_created = False
        temporary_password = None

        if user is not None:
            if not user.is_active:
                raise TenantUserConflictError("This user account is inactive.")

            existing_membership = repository.get_membership_by_user(
                db,
                user.id,
            )

            if existing_membership is not None:
                raise TenantUserConflictError("This user already belongs to this tenant.")

        else:
            if not full_name:
                raise TenantUserValidationError("Full name is required for a new user account.")

            temporary_password = secrets.token_urlsafe(18)

            user = User(
                full_name=full_name.strip(),
                email=normalized_email,
                password_hash=hash_password(temporary_password),
                is_active=True,
                must_change_password=True,
            )

            db.add(user)
            db.flush()

            account_created = True

        membership = Membership(
            tenant_id=db.tenant_id,
            user_id=user.id,
        )

        db.add(membership)
        db.flush()

        membership_role = MembershipRole(
            tenant_id=db.tenant_id,
            membership_id=membership.id,
            role_id=role.id,
        )

        db.add(membership_role)
        db.commit()

        row = repository.get_membership_details(
            db,
            membership.id,
        )

        return {
            **_response_data(row),
            "account_created": account_created,
            "temporary_password": temporary_password,
        }

    except (TenantUserConflictError, TenantUserValidationError):
        db.rollback()
        raise

    except IntegrityError as exc:
        db.rollback()
        raise TenantUserConflictError(
            "A user with this email or tenant membership already exists."
        ) from exc

    except Exception:
        db.rollback()
        raise


def reset_temporary_password(
    db: Session,
    *,
    membership_id: UUID,
    current_user_id: UUID,
):
    membership = repository.get_membership(
        db,
        membership_id,
    )

    if membership is None:
        raise TenantUserNotFoundError("Membership not found.")

    actor_role = _get_actor_role(
        db,
        current_user_id,
    )

    if actor_role.name != "Owner":
        raise TenantUserValidationError("Only an Owner can reset temporary passwords.")

    target_user = db.get(User, membership.user_id)

    if target_user is None:
        raise TenantUserNotFoundError("User not found.")

    if not target_user.is_active:
        raise TenantUserConflictError("Cannot reset the password of an inactive user.")

    if not target_user.must_change_password:
        raise TenantUserConflictError("This user is no longer using a temporary password.")

    temporary_password = secrets.token_urlsafe(18)

    try:
        target_user.password_hash = hash_password(temporary_password)
        target_user.must_change_password = True

        security_audit_logs.record(
            db,
            SecurityAuditLogCreate(
                target_user_id=target_user.id,
                action=SecurityAuditAction.TEMPORARY_PASSWORD_RESET,
                description=("Temporary password regenerated by tenant Owner."),
            ),
            recorded_by_user_id=current_user_id,
        )

        db.commit()

        return {
            "membership_id": membership.id,
            "temporary_password": temporary_password,
            "must_change_password": True,
        }

    except Exception:
        db.rollback()
        raise
