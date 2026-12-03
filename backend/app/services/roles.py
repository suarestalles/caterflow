from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.core.permissions import (
    DEFAULT_ROLE_DESCRIPTIONS,
    DEFAULT_ROLE_PERMISSIONS,
    PERMISSION_CATALOG,
)
from app.db.tenant_session import TenantSession
from app.models.permission import Permission
from app.models.role import Role
from app.models.role_permission import RolePermission
from app.repositories import roles as repository


class RoleNotFoundError(Exception):
    pass


class RolePermissionsForbiddenError(Exception):
    pass


class RolePermissionsValidationError(Exception):
    pass


class RoleNameConflictError(Exception):
    pass


class RoleSystemError(Exception):
    pass


class RoleInUseError(Exception):
    pass


def provision_default_roles(
    db: TenantSession,
    tenant_id: UUID,
) -> dict[str, Role]:
    """Create default tenant roles and grant their initial permissions."""
    if db.platform_access or db.tenant_id != tenant_id:
        raise PermissionError("A matching tenant-scoped session is required.")

    role_names = list(DEFAULT_ROLE_PERMISSIONS)

    roles = db.scalars(select(Role).where(Role.name.in_(role_names))).all()

    roles_by_name = {role.name: role for role in roles}

    for role_name, description in DEFAULT_ROLE_DESCRIPTIONS.items():
        role = roles_by_name.get(role_name)

        if role is not None:
            if not role.is_system:
                raise ValueError(f"Role name '{role_name}' is reserved for system roles.")
            continue

        role = Role(
            tenant_id=tenant_id,
            name=role_name,
            description=description,
            is_system=True,
        )
        db.add(role)
        roles_by_name[role_name] = role

    db.flush()

    required_codes = {
        code.value for permissions in DEFAULT_ROLE_PERMISSIONS.values() for code in permissions
    }

    permissions = db.scalars(select(Permission).where(Permission.code.in_(required_codes))).all()

    permissions_by_code = {permission.code: permission for permission in permissions}

    missing_codes = required_codes - permissions_by_code.keys()

    if missing_codes:
        missing = ", ".join(sorted(missing_codes))
        raise RuntimeError(f"Permission catalog is missing required codes: {missing}")

    role_ids = [role.id for role in roles_by_name.values()]

    existing_assignments = db.execute(
        select(
            RolePermission.role_id,
            RolePermission.permission_id,
        ).where(RolePermission.role_id.in_(role_ids))
    ).all()

    assigned = {(role_id, permission_id) for role_id, permission_id in existing_assignments}

    for role_name, role in roles_by_name.items():
        for permission_code in DEFAULT_ROLE_PERMISSIONS[role_name]:
            permission = permissions_by_code[permission_code.value]
            assignment = (role.id, permission.id)

            if assignment in assigned:
                continue

            db.add(
                RolePermission(
                    tenant_id=tenant_id,
                    role_id=role.id,
                    permission_id=permission.id,
                )
            )
            assigned.add(assignment)

    db.flush()

    return roles_by_name


def _validate_owner(
    db: TenantSession,
    current_user_id: UUID,
) -> None:
    actor_roles = repository.get_actor_roles(
        db,
        current_user_id,
    )

    if not any(role.name == "Owner" for role in actor_roles):
        raise RolePermissionsForbiddenError("Only an Owner can manage roles and permissions.")


def _validate_custom_role(role: Role) -> None:
    if role.is_system:
        raise RoleSystemError("System roles cannot be modified or deleted.")


def _validate_role_name(name: str) -> str:
    normalized_name = name.strip()

    if len(normalized_name) < 2:
        raise RolePermissionsValidationError("Role name must contain at least 2 characters.")

    if len(normalized_name) > 100:
        raise RolePermissionsValidationError("Role name cannot exceed 100 characters.")

    reserved_names = {role_name.lower() for role_name in DEFAULT_ROLE_DESCRIPTIONS}

    if normalized_name.lower() in reserved_names:
        raise RolePermissionsValidationError("This name is reserved for a system role.")

    return normalized_name


def list_roles(db: TenantSession) -> list[Role]:
    return repository.list_roles(db)


def create_role(
    db: TenantSession,
    *,
    name: str,
    description: str | None,
    current_user_id: UUID,
) -> Role:
    _validate_owner(db, current_user_id)

    normalized_name = _validate_role_name(name)

    if repository.get_role_by_name(db, normalized_name) is not None:
        raise RoleNameConflictError("A role with this name already exists.")

    try:
        role = repository.create_role(
            db,
            name=normalized_name,
            description=description.strip() if description else None,
        )
        db.commit()
        db.refresh(role)
        return role

    except IntegrityError as exc:
        db.rollback()
        raise RoleNameConflictError("A role with this name already exists.") from exc

    except Exception:
        db.rollback()
        raise


def update_role(
    db: TenantSession,
    *,
    role_id: UUID,
    name: str | None,
    description: str | None,
    update_fields: set[str],
    current_user_id: UUID,
) -> Role:
    _validate_owner(db, current_user_id)

    role = repository.get_role(db, role_id)

    if role is None:
        raise RoleNotFoundError("Role not found.")

    _validate_custom_role(role)

    if "name" in update_fields:
        if name is None:
            raise RolePermissionsValidationError("Role name cannot be empty.")

        normalized_name = _validate_role_name(name)

        existing_role = repository.get_role_by_name(
            db,
            normalized_name,
            exclude_role_id=role.id,
        )

        if existing_role is not None:
            raise RoleNameConflictError("A role with this name already exists.")

        role.name = normalized_name

    if "description" in update_fields:
        role.description = description.strip() if description else None

    try:
        db.commit()
        db.refresh(role)
        return role

    except IntegrityError as exc:
        db.rollback()
        raise RoleNameConflictError("A role with this name already exists.") from exc

    except Exception:
        db.rollback()
        raise


def delete_role(
    db: TenantSession,
    *,
    role_id: UUID,
    current_user_id: UUID,
) -> None:
    _validate_owner(db, current_user_id)

    role = repository.get_role(db, role_id)

    if role is None:
        raise RoleNotFoundError("Role not found.")

    _validate_custom_role(role)

    assigned_memberships = repository.count_role_memberships(
        db,
        role.id,
    )

    if assigned_memberships:
        raise RoleInUseError(
            "This role is assigned to users. Reassign those users before deleting it."
        )

    try:
        db.delete(role)
        db.commit()

    except Exception:
        db.rollback()
        raise


def get_role_permissions(
    db: TenantSession,
    *,
    role_id: UUID,
    current_user_id: UUID,
) -> dict:
    _validate_owner(db, current_user_id)

    role = repository.get_role(db, role_id)

    if role is None:
        raise RoleNotFoundError("Role not found.")

    enabled_permission_ids = repository.list_role_permission_ids(
        db,
        role.id,
    )

    permissions = repository.list_permissions(db)

    catalog_by_code = {item.code.value: item for item in PERMISSION_CATALOG}

    return {
        "role_id": role.id,
        "role_name": role.name,
        "is_system": role.is_system,
        "permissions": [
            {
                "code": permission.code,
                "module": catalog_by_code[permission.code].module,
                "description": catalog_by_code[permission.code].description,
                "enabled": permission.id in enabled_permission_ids,
            }
            for permission in permissions
            if permission.code in catalog_by_code
        ],
    }


def update_role_permissions(
    db: TenantSession,
    *,
    role_id: UUID,
    permission_codes: list[str],
    current_user_id: UUID,
) -> dict:
    _validate_owner(db, current_user_id)

    role = repository.get_role(db, role_id)

    if role is None:
        raise RoleNotFoundError("Role not found.")

    if role.name == "Owner":
        raise RolePermissionsForbiddenError("Owner permissions cannot be modified.")

    if len(permission_codes) != len(set(permission_codes)):
        raise RolePermissionsValidationError("Duplicate permission codes are not allowed.")

    valid_codes = {item.code.value for item in PERMISSION_CATALOG}

    invalid_codes = set(permission_codes) - valid_codes

    if invalid_codes:
        raise RolePermissionsValidationError(
            f"Invalid permission codes: {', '.join(sorted(invalid_codes))}"
        )

    try:
        permissions = repository.get_permissions_by_codes(
            db,
            permission_codes,
        )

        if len(permissions) != len(permission_codes):
            raise RolePermissionsValidationError(
                "Some permissions are missing from the database catalog."
            )

        repository.replace_role_permissions(
            db,
            role_id=role.id,
            permission_ids=[permission.id for permission in permissions],
        )

        db.commit()

    except Exception:
        db.rollback()
        raise

    return get_role_permissions(
        db,
        role_id=role.id,
        current_user_id=current_user_id,
    )
