from datetime import UTC, datetime, timedelta
from uuid import uuid4

import jwt
from pwdlib import PasswordHash

from app.core.config import settings

password_hash = PasswordHash.recommended()


def hash_password(password: str) -> str:
    """Generate an Argon2id password hash."""
    return password_hash.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    """Verify a password against its stored hash."""
    return password_hash.verify(password, hashed_password)


def create_access_token(
    subject: str,
    tenant_id: str | None = None,
    expires_delta: timedelta | None = None,
    session_id: str | None = None,
) -> str:
    """Create a signed JWT access token."""
    now = datetime.now(UTC)
    expires_at = now + (
        expires_delta
        if expires_delta is not None
        else timedelta(minutes=settings.access_token_expire_minutes)
    )

    payload = {
        "sub": subject,
        "type": "access",
        "iat": now,
        "exp": expires_at,
    }

    if tenant_id is not None:
        payload["tenant_id"] = tenant_id

    if session_id is not None:
        payload["sid"] = session_id

    return jwt.encode(
        payload,
        settings.jwt_secret_key.get_secret_value(),
        algorithm=settings.jwt_algorithm,
    )


def decode_access_token(token: str) -> dict:
    """Decode and validate a JWT access token."""
    payload = jwt.decode(
        token,
        settings.jwt_secret_key.get_secret_value(),
        algorithms=[settings.jwt_algorithm],
        options={"require": ["exp", "iat", "sub", "type"]},
    )

    if payload["type"] != "access":
        raise jwt.InvalidTokenError("Invalid token type")

    return payload



def create_tenant_selection_token(
    subject: str,
    expires_delta: timedelta | None = None,
    jti: str | None = None,
) -> str:
    """Create a short-lived token exclusively for tenant selection."""
    now = datetime.now(UTC)
    expires_at = now + (
        expires_delta
        if expires_delta is not None
        else timedelta(
            minutes=settings.tenant_selection_token_expire_minutes
        )
    )

    payload = {
        "sub": subject,
        "type": "tenant_selection",
        "jti": jti or str(uuid4()),
        "iat": now,
        "exp": expires_at,
    }

    return jwt.encode(
        payload,
        settings.jwt_secret_key.get_secret_value(),
        algorithm=settings.jwt_algorithm,
    )


def decode_tenant_selection_token(token: str) -> dict:
    """Decode and validate a tenant-selection-only token."""
    payload = jwt.decode(
        token,
        settings.jwt_secret_key.get_secret_value(),
        algorithms=[settings.jwt_algorithm],
        options={"require": ["exp", "iat", "sub", "type", "jti"]},
    )

    if payload["type"] != "tenant_selection":
        raise jwt.InvalidTokenError("Invalid token type")

    return payload
