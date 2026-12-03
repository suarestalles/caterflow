from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.v1.deps import (
    AuthContext,
    PlatformAdminContext,
    get_auth_context,
    get_current_platform_admin,
)
from app.core.security import hash_password, verify_password
from app.db.session import get_db
from app.models.tenant import Tenant
from app.repositories import auth as auth_repository
from app.schemas.auth import (
    ChangePasswordRequest,
    LoginRequest,
    PlatformLoginRequest,
    PlatformSessionResponse,
    RefreshTokenRequest,
    TenantLoginResponse,
    TenantSelectionRequest,
    TenantSessionInfo,
    TenantSessionResponse,
    TenantSwitchRequest,
    TokenResponse,
    UserSessionResponse,
)
from app.services.auth import (
    InvalidCredentialsError,
    InvalidTenantSelectionTokenError,
    PlatformAccessDeniedError,
    TenantAccessDeniedError,
    create_tenant_selection,
    get_tenants_for_login,
    login_platform,
    select_tenant,
    switch_tenant,
)
from app.services.refresh_tokens import (
    InactiveSessionError,
    InvalidRefreshTokenError,
    RefreshTokenReuseError,
    create_session_tokens,
    revoke_refresh_token,
    rotate_refresh_token,
)

router = APIRouter(tags=["Authentication"])


@router.post("/login", response_model=TenantLoginResponse)
def login(
    payload: LoginRequest,
    db: Session = Depends(get_db),
) -> TenantLoginResponse:
    try:
        user, tenants = get_tenants_for_login(
            db=db,
            email=str(payload.email),
            password=payload.password,
        )
    except InvalidCredentialsError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None
    except TenantAccessDeniedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to an active tenant.",
        ) from None

    if len(tenants) > 1:
        return TenantLoginResponse(
            requires_tenant_selection=True,
            selection_token=create_tenant_selection(db, user.id),
            tenants=[
                TenantSessionInfo(
                    id=tenant.id,
                    name=tenant.name,
                )
                for tenant in tenants
            ],
        )
    
    tenant = tenants[0]

    access_token, refresh_token = create_session_tokens(
        db=db,
        user_id=user.id,
        tenant_id=tenant.id,
    )

    return TenantLoginResponse(
        requires_tenant_selection=False,
        access_token=access_token,
        refresh_token=refresh_token,
    )




@router.post("/platform/login", response_model=TokenResponse)
def platform_login_endpoint(
    payload: PlatformLoginRequest,
    db: Session = Depends(get_db),
) -> TokenResponse:
    try:
        user_id = login_platform(
            db=db,
            email=str(payload.email),
            password=payload.password,
        )
    except InvalidCredentialsError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None
    except PlatformAccessDeniedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have platform administrator access.",
        ) from None

    access_token, refresh_token = create_session_tokens(
        db=db,
        user_id=user_id,
        tenant_id=None,
    )

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
    )


@router.post(
    "/select-tenant",
    response_model=TokenResponse,
)
def select_tenant_endpoint(
    payload: TenantSelectionRequest,
    db: Session = Depends(get_db),
) -> TokenResponse:
    try:
        user_id = select_tenant(
            db=db,
            selection_token=payload.selection_token,
            tenant_id=payload.tenant_id,
        )
    except InvalidTenantSelectionTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired tenant selection token.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None
    except TenantAccessDeniedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this tenant.",
        ) from None

    access_token, refresh_token = create_session_tokens(
        db=db,
        user_id=user_id,
        tenant_id=payload.tenant_id,
    )

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
    )

@router.post(
    "/switch-tenant",
    response_model=TokenResponse,
)
def switch_tenant_endpoint(
    payload: TenantSwitchRequest,
    auth: AuthContext = Depends(get_auth_context),
    db: Session = Depends(get_db),
) -> TokenResponse:
    try:
        access_token, refresh_token = switch_tenant(
            db=db,
            user_id=auth.user.id,
            current_tenant_id=auth.tenant_id,
            current_session_id=auth.session_id,
            new_tenant_id=payload.tenant_id,
        )
    except InactiveSessionError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="The current session is no longer active.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None
    except InvalidTenantSelectionTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None
    except TenantAccessDeniedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this tenant.",
        ) from None

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
    )


@router.post("/refresh", response_model=TokenResponse)
def refresh(
    payload: RefreshTokenRequest,
    db: Session = Depends(get_db),
) -> TokenResponse:
    try:
        access_token, refresh_token = rotate_refresh_token(
            db=db,
            raw_token=payload.refresh_token,
        )
    except RefreshTokenReuseError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token reuse detected. Please sign in again.",
        ) from None
    except InvalidRefreshTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token.",
        ) from None

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
    )


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    payload: RefreshTokenRequest,
    db: Session = Depends(get_db),
) -> Response:
    revoke_refresh_token(
        db=db,
        raw_token=payload.refresh_token,
    )

    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/me", response_model=TenantSessionResponse)
def get_tenant_session(
    auth: AuthContext = Depends(get_auth_context),
    db: Session = Depends(get_db),
) -> TenantSessionResponse:
    tenant = db.scalar(
        select(Tenant).where(Tenant.id == auth.tenant_id)
    )

    if tenant is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Tenant session is no longer valid.",
        )

    available_tenants = auth_repository.get_active_tenants_for_user(
        db,
        auth.user.id,
    )

    return TenantSessionResponse(
        user=UserSessionResponse(
            id=auth.user.id,
            full_name=auth.user.full_name,
            email=auth.user.email,
            must_change_password=auth.user.must_change_password
        ),
        tenant=TenantSessionInfo(
            id=tenant.id,
            name=tenant.name,
        ),
        available_tenants=[
            TenantSessionInfo(
                id=item.id,
                name=item.name,
            )
            for item in available_tenants
        ],
    )


@router.get("/platform/me", response_model=PlatformSessionResponse)
def get_platform_session(
    auth: PlatformAdminContext = Depends(get_current_platform_admin),
) -> PlatformSessionResponse:
    return PlatformSessionResponse(
        user=UserSessionResponse(
            id=auth.user.id,
            full_name=auth.user.full_name,
            email=auth.user.email,
        ),
    )


@router.post("/change-password", status_code=status.HTTP_204_NO_CONTENT)
def change_password(
    payload: ChangePasswordRequest,
    auth: AuthContext = Depends(get_auth_context),
    db: Session = Depends(get_db),
) -> Response:
    if not verify_password(payload.current_password, auth.user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    if payload.current_password == payload.new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The new password must be different from the current password.",
        )

    auth.user.password_hash = hash_password(payload.new_password)
    auth.user.must_change_password = False

    db.add(auth.user)
    db.commit()

    return Response(status_code=status.HTTP_204_NO_CONTENT)