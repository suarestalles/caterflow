from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status

from app.api.v1.deps import (
    AuthContext,
    get_auth_context,
    get_current_tenant_db,
    require_permission,
)
from app.core.permissions import PermissionCode
from app.db.tenant_session import TenantSession
from app.schemas.role import RoleCreate, RoleResponse, RoleUpdate
from app.schemas.role_permissions import (
    RolePermissionsResponse,
    RolePermissionsUpdate,
)
from app.services.roles import (
    RoleInUseError,
    RoleNameConflictError,
    RoleNotFoundError,
    RolePermissionsForbiddenError,
    RolePermissionsValidationError,
    RoleSystemError,
    create_role,
    delete_role,
    get_role_permissions,
    list_roles,
    update_role,
    update_role_permissions,
)

router = APIRouter()


def _role_response(role) -> dict:
    return {
        "id": role.id,
        "name": role.name,
        "description": role.description,
        "is_system": role.is_system,
    }


@router.get(
    "/",
    response_model=list[RoleResponse],
    tags=["Roles"],
    dependencies=[Depends(require_permission(PermissionCode.ROLES_READ))],
)
def list_roles_endpoint(
    db: TenantSession = Depends(get_current_tenant_db),
):
    return [_role_response(role) for role in list_roles(db)]


@router.post(
    "/",
    response_model=RoleResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Roles"],
    dependencies=[Depends(require_permission(PermissionCode.ROLES_CREATE))],
)
def create_role_endpoint(
    payload: RoleCreate,
    auth: AuthContext = Depends(get_auth_context),
    db: TenantSession = Depends(get_current_tenant_db),
):
    try:
        role = create_role(
            db,
            name=payload.name,
            description=payload.description,
            current_user_id=auth.user.id,
        )
        return _role_response(role)

    except RolePermissionsForbiddenError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc

    except RoleNameConflictError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    except RolePermissionsValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc


@router.patch(
    "/{role_id}",
    response_model=RoleResponse,
    tags=["Roles"],
    dependencies=[Depends(require_permission(PermissionCode.ROLES_UPDATE))],
)
def update_role_endpoint(
    role_id: UUID,
    payload: RoleUpdate,
    auth: AuthContext = Depends(get_auth_context),
    db: TenantSession = Depends(get_current_tenant_db),
):
    try:
        role = update_role(
            db,
            role_id=role_id,
            name=payload.name,
            description=payload.description,
            update_fields=payload.model_fields_set,
            current_user_id=auth.user.id,
        )
        return _role_response(role)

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

    except RoleSystemError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc

    except RoleNameConflictError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    except RolePermissionsValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc


@router.delete(
    "/{role_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    tags=["Roles"],
    dependencies=[Depends(require_permission(PermissionCode.ROLES_DELETE))],
)
def delete_role_endpoint(
    role_id: UUID,
    auth: AuthContext = Depends(get_auth_context),
    db: TenantSession = Depends(get_current_tenant_db),
):
    try:
        delete_role(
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

    except RoleSystemError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc

    except RoleInUseError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc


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
