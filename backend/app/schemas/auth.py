from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, field_validator


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        if isinstance(value, str):
            return value.strip().lower()
        return value


class PlatformLoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        if isinstance(value, str):
            return value.strip().lower()
        return value


class RefreshTokenRequest(BaseModel):
    refresh_token: str = Field(min_length=1)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1)
    new_password: str = Field(min_length=12, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class UserSessionResponse(BaseModel):
    id: UUID
    full_name: str
    email: EmailStr
    must_change_password: bool = False


class TenantSessionInfo(BaseModel):
    id: UUID
    name: str


class TenantLoginResponse(BaseModel):
    requires_tenant_selection: bool
    access_token: str | None = None
    refresh_token: str | None = None
    selection_token: str | None = None
    tenants: list[TenantSessionInfo] = Field(default_factory=list)


class TenantSelectionRequest(BaseModel):
    selection_token: str = Field(min_length=1)
    tenant_id: UUID


class TenantSessionResponse(BaseModel):
    user: UserSessionResponse
    tenant: TenantSessionInfo
    available_tenants: list[TenantSessionInfo] = Field(
        default_factory=list,
    )


class PlatformSessionResponse(BaseModel):
    user: UserSessionResponse
    is_platform_admin: bool = True


class TenantSwitchRequest(BaseModel):
    tenant_id: UUID
