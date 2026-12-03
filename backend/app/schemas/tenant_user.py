from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, field_validator


class TenantUserInviteCreate(BaseModel):
    email: EmailStr
    role_id: UUID

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value):
        if isinstance(value, str):
            return value.strip().lower()
        return value


class TenantUserRoleUpdate(BaseModel):
    role_id: UUID


class TenantUserResponse(BaseModel):
    id: UUID
    user_id: UUID
    full_name: str
    email: EmailStr
    is_active: bool
    role_id: UUID
    role_name: str
    joined_at: datetime
    must_change_password: bool


class TenantUserListResponse(BaseModel):
    items: list[TenantUserResponse]
    total: int
    offset: int
    limit: int


class TenantInvitationCreateResponse(BaseModel):
    email: EmailStr
    invitation_token: str
    expires_at: datetime


class TenantInvitationAcceptNewUser(BaseModel):
    token: str = Field(min_length=32)
    full_name: str = Field(min_length=1, max_length=150)
    password: str = Field(min_length=12, max_length=128)

    @field_validator("full_name", mode="before")
    @classmethod
    def normalize_name(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value


class TenantInvitationAcceptExistingUser(BaseModel):
    token: str = Field(min_length=32)


class TenantInvitationAcceptResponse(BaseModel):
    user_id: UUID
    tenant_id: UUID
    membership_id: UUID


class TenantUserCreate(BaseModel):
    full_name: str | None = Field(
        default=None,
        min_length=1,
        max_length=150,
    )
    email: EmailStr
    role_id: UUID

    @field_validator("full_name", mode="before")
    @classmethod
    def normalize_name(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value):
        if isinstance(value, str):
            return value.strip().lower()
        return value


class TenantUserCreateResponse(TenantUserResponse):
    account_created: bool
    temporary_password: str | None = None


class TemporaryPasswordResetRequest(BaseModel):
    owner_password: str = Field(min_length=1, max_length=128)


class TemporaryPasswordResetResponse(BaseModel):
    membership_id: UUID
    temporary_password: str
    must_change_password: bool = True
