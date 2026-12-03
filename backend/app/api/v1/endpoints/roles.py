from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select

from app.api.v1.deps import (
    AuthContext,
    get_auth_context,
    get_current_tenant_db,
    require_permission,
)
from app.core.permissions import PermissionCode
from app.db.tenant_session import TenantSession
from app.models.role import Role
from app.schemas.role_permissions import (
    RolePermissionsResponse,
    RolePermissionsUpdate,
)
from app.services.roles import (
    RoleNotFoundError,
    RolePermissionsForbiddenError,
    RolePermissionsValidationError,
    get_role_permissions,
    update_role_permissions,
)

router = APIRouter()


@router.get(
    "/",
    tags=["Roles"],
    dependencies=[Depends(require_permission(PermissionCode.ROLES_READ))],
)
def list_roles(
    db: TenantSession = Depends(get_current_tenant_db),
):
    roles = db.scalars(select(Role).order_by(Role.name)).all()

    return [
        {
            "id": str(role.id),
            "name": role.name,
            "description": role.description,
            "is_system": role.is_system,
        }
        for role in roles
    ]


@router.get(
    "/{role_id}/permissions",
    response_model=RolePermissionsResponse,
    tags=["Role Permissions"],
    dependencies=[Depends(require_permission(PermissionCode.ROLES_PERMISSIONS_VIEW))],
)
def get_role_permissions_endpoint(
    role_id: UUID,
    auth: AuthContext = Depends(get_auth_context),
    db: TenantSession = Depends(get_current_tenant_db),
):
    try:
        return get_role_permissions(
            db,
            role_id=role_id,
            current_user_id=auth.user.id,
        )

    except RoleNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    except RolePermissionsForbiddenError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc


@router.put(
    "/{role_id}/permissions",
    response_model=RolePermissionsResponse,
    tags=["Role Permissions"],
    dependencies=[Depends(require_permission(PermissionCode.ROLES_PERMISSIONS_MANAGE))],
)
def update_role_permissions_endpoint(
    role_id: UUID,
    payload: RolePermissionsUpdate,
    auth: AuthContext = Depends(get_auth_context),
    db: TenantSession = Depends(get_current_tenant_db),
):
    try:
        return update_role_permissions(
            db,
            role_id=role_id,
            permission_codes=payload.permission_codes,
            current_user_id=auth.user.id,
        )

    except RoleNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    except RolePermissionsForbiddenError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc

    except RolePermissionsValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc
