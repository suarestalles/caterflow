from datetime import UTC, datetime
from uuid import UUID, uuid4

from sqlalchemy import select, update
from sqlalchemy.orm import Session

import jwt

from app.core.security import (
    create_access_token,
    create_tenant_selection_token,
    decode_tenant_selection_token,
    verify_password,
)
from app.models.tenant import Tenant
from app.models.tenant_selection_token import TenantSelectionToken
from app.models.user import User
from app.repositories import auth as auth_repository
from app.services.refresh_tokens import switch_session_tokens


class InvalidCredentialsError(Exception):
    pass


class TenantAccessDeniedError(Exception):
    pass


class InvalidTenantSelectionTokenError(Exception):
    pass


class PlatformAccessDeniedError(Exception):
    pass


def authenticate_user(
    db: Session,
    email: str,
    password: str,
) -> User:
    normalized_email = email.strip().lower()

    user = auth_repository.get_active_user_by_email(
        db,
        normalized_email,
    )

    if user is None or not verify_password(
        password,
        user.password_hash,
    ):
        raise InvalidCredentialsError

    return user


def login_tenant(
    db: Session,
    email: str,
    password: str,
    tenant_id: UUID,
) -> str:
    user = authenticate_user(db, email, password)

    return issue_tenant_access_token(
        db=db,
        user_id=user.id,
        tenant_id=tenant_id,
    )


def login_platform(
    db: Session,
    email: str,
    password: str,
) -> UUID:
    user = authenticate_user(db, email, password)

    platform_admin = auth_repository.get_active_platform_admin(
        db,
        user.id,
    )

    if platform_admin is None:
        raise PlatformAccessDeniedError

    return user.id



def get_tenants_for_login(
    db: Session,
    email: str,
    password: str,
) -> tuple[User, list[Tenant]]:
    user = authenticate_user(db, email, password)

    tenants = auth_repository.get_active_tenants_for_user(
        db,
        user.id,
    )

    if not tenants:
        raise TenantAccessDeniedError

    return user, tenants



def create_tenant_selection(
    db: Session,
    user_id: UUID,
) -> str:
    jti = str(uuid4())

    token = create_tenant_selection_token(
        subject=str(user_id),
        jti=jti,
    )

    payload = decode_tenant_selection_token(token)

    db.add(
        TenantSelectionToken(
            user_id=user_id,
            jti=jti,
            expires_at=datetime.fromtimestamp(
                payload["exp"],
                UTC,
            ),
        )
    )
    db.commit()

    return token


def select_tenant(
    db: Session,
    selection_token: str,
    tenant_id: UUID,
) -> UUID:
    try:
        payload = decode_tenant_selection_token(selection_token)
        user_id = UUID(payload["sub"])
        jti = payload["jti"]

        if not isinstance(jti, str):
            raise ValueError("Invalid token identifier")

    except (jwt.PyJWTError, KeyError, TypeError, ValueError):
        raise InvalidTenantSelectionTokenError from None

    user = auth_repository.get_active_user_by_id(
        db,
        user_id,
    )

    if user is None:
        raise InvalidTenantSelectionTokenError

    tenant = auth_repository.get_active_tenant_for_user(
        db,
        user_id,
        tenant_id,
    )

    if tenant is None:
        raise TenantAccessDeniedError

    now = datetime.now(UTC)

    consumed_token_id = db.scalar(
        update(TenantSelectionToken)
        .where(
            TenantSelectionToken.jti == jti,
            TenantSelectionToken.user_id == user_id,
            TenantSelectionToken.expires_at > now,
            TenantSelectionToken.consumed_at.is_(None),
        )
        .values(consumed_at=now)
        .returning(TenantSelectionToken.id)
    )

    if consumed_token_id is None:
        raise InvalidTenantSelectionTokenError

    return user.id




def issue_tenant_access_token(
    db: Session,
    user_id: UUID,
    tenant_id: UUID,
) -> str:
    user = auth_repository.get_active_user_by_id(
        db,
        user_id,
    )

    tenant = auth_repository.get_active_tenant_for_user(
        db,
        user_id,
        tenant_id,
    )

    if user is None or tenant is None:
        raise TenantAccessDeniedError

    return create_access_token(
        subject=str(user.id),
        tenant_id=str(tenant.id),
    )


def switch_tenant(
    db: Session,
    user_id: UUID,
    current_tenant_id: UUID,
    current_session_id: UUID,
    new_tenant_id: UUID,
) -> tuple[str, str]:
    user = auth_repository.get_active_user_by_id(
        db,
        user_id,
    )

    if user is None:
        raise InvalidTenantSelectionTokenError

    tenant = auth_repository.get_active_tenant_for_user(
        db,
        user_id,
        new_tenant_id,
    )

    if tenant is None:
        raise TenantAccessDeniedError

    return switch_session_tokens(
        db=db,
        user_id=user_id,
        current_tenant_id=current_tenant_id,
        current_family_id=current_session_id,
        new_tenant_id=new_tenant_id,
    )