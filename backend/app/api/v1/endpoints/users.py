
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.api.v1.deps import (
    AuthContext,
    get_auth_context,
    get_current_tenant_db,
    require_permission,
)
from app.core.permissions import PermissionCode
from app.core.security import verify_password
from app.db.session import get_db
from app.db.tenant_session import TenantSession
from app.schemas.tenant_user import (
    TemporaryPasswordResetRequest,
    TemporaryPasswordResetResponse,
    TenantInvitationAcceptExistingUser,
    TenantInvitationAcceptNewUser,
    TenantInvitationAcceptResponse,
    TenantInvitationCreateResponse,
    TenantUserCreate,
    TenantUserCreateResponse,
    TenantUserInviteCreate,
    TenantUserListResponse,
    TenantUserResponse,
    TenantUserRoleUpdate,
)
from app.services.tenant_invitations import (
    TenantInvitationConflictError,
    TenantInvitationNotFoundError,
    TenantInvitationValidationError,
    accept_tenant_invitation_for_existing_user,
    accept_tenant_invitation_for_new_user,
)
from app.services.tenant_users import (
    TenantUserConflictError,
    TenantUserNotFoundError,
    TenantUserValidationError,
    create_invitation,
    create_tenant_user,
    list_tenant_users,
    remove_member,
    reset_temporary_password,
    update_member_role,
)
from app.services.user_action_tokens import InvalidUserActionTokenError

router = APIRouter(tags=["Tenant Users"])


@router.post(
    "/",
    response_model=TenantUserCreateResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[
        Depends(require_permission(PermissionCode.USERS_INVITE))
    ],
)
def create_user_endpoint(
    payload: TenantUserCreate,
    auth: AuthContext = Depends(get_auth_context),
    db: TenantSession = Depends(get_current_tenant_db),
):
    try:
        return create_tenant_user(
            db,
            current_user_id=auth.user.id,
            full_name=payload.full_name,
            email=str(payload.email),
            role_id=payload.role_id,
        )

    except TenantUserNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    except TenantUserConflictError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    except TenantUserValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc


@router.get(
    "/",
    response_model=TenantUserListResponse,
    dependencies=[
        Depends(require_permission(PermissionCode.USERS_READ))
    ],
)
def list_users_endpoint(
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(default=None, max_length=200),
    db: TenantSession = Depends(get_current_tenant_db),
):
    items, total = list_tenant_users(
        db,
        offset=offset,
        limit=limit,
        search=search,
    )

    return TenantUserListResponse(
        items=items,
        total=total,
        offset=offset,
        limit=limit,
    )


@router.post(
    "/invitations",
    response_model=TenantInvitationCreateResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[
        Depends(require_permission(PermissionCode.USERS_INVITE))
    ],
)
def create_invitation_endpoint(
    payload: TenantUserInviteCreate,
    auth: AuthContext = Depends(get_auth_context),
    db: TenantSession = Depends(get_current_tenant_db),
):
    try:
        return create_invitation(
            db,
            current_user_id=auth.user.id,
            email=str(payload.email),
            role_id=payload.role_id,
        )

    except TenantUserNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    except TenantUserValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc

    except TenantInvitationConflictError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    except TenantInvitationValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc


@router.patch(
    "/{membership_id}/role",
    response_model=TenantUserResponse,
    dependencies=[
        Depends(require_permission(PermissionCode.USERS_UPDATE))
    ],
)
def update_member_role_endpoint(
    membership_id: UUID,
    payload: TenantUserRoleUpdate,
    auth: AuthContext = Depends(get_auth_context),
    db: TenantSession = Depends(get_current_tenant_db),
):
    try:
        return update_member_role(
            db,
            membership_id=membership_id,
            role_id=payload.role_id,
            current_user_id=auth.user.id,
        )

    except TenantUserNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    except TenantUserConflictError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    except TenantUserValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc


@router.delete(
    "/{membership_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[
        Depends(require_permission(PermissionCode.USERS_DEACTIVATE))
    ],
)
def remove_member_endpoint(
    membership_id: UUID,
    auth: AuthContext = Depends(get_auth_context),
    db: TenantSession = Depends(get_current_tenant_db),
):
    try:
        remove_member(
            db,
            membership_id=membership_id,
            current_user_id=auth.user.id,
        )

    except TenantUserNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    except TenantUserConflictError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    except TenantUserValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc

    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/invitations/accept",
    response_model=TenantInvitationAcceptResponse,
)
def accept_invitation_new_user_endpoint(
    payload: TenantInvitationAcceptNewUser,
    db: Session = Depends(get_db),
):
    try:
        return accept_tenant_invitation_for_new_user(
            db=db,
            raw_token=payload.token,
            full_name=payload.full_name,
            password=payload.password,
        )

    except InvalidUserActionTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    except TenantInvitationNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    except TenantInvitationConflictError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    except TenantInvitationValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc


@router.post(
    "/invitations/accept-existing",
    response_model=TenantInvitationAcceptResponse,
)
def accept_invitation_existing_user_endpoint(
    payload: TenantInvitationAcceptExistingUser,
    auth: AuthContext = Depends(get_auth_context),
    db: Session = Depends(get_db),
):
    try:
        return accept_tenant_invitation_for_existing_user(
            db=db,
            raw_token=payload.token,
            authenticated_user_id=auth.user.id,
        )

    except InvalidUserActionTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    except TenantInvitationNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    except TenantInvitationConflictError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    except TenantInvitationValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc


@router.post(
    "/{membership_id}/reset-temporary-password",
    response_model=TemporaryPasswordResetResponse,
    dependencies=[
        Depends(require_permission(PermissionCode.USERS_UPDATE))
    ],
)
def reset_temporary_password_endpoint(
    membership_id: UUID,
    payload: TemporaryPasswordResetRequest,
    auth: AuthContext = Depends(get_auth_context),
    db: TenantSession = Depends(get_current_tenant_db),
):
    if not verify_password(
        payload.owner_password,
        auth.user.password_hash,
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid confirmation password.",
        )

    try:
        return reset_temporary_password(
            db,
            membership_id=membership_id,
            current_user_id=auth.user.id,
        )

    except TenantUserNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    except TenantUserConflictError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    except TenantUserValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc