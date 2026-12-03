from uuid import UUID

from pydantic import BaseModel, Field


class RolePermissionItem(BaseModel):
    code: str
    module: str
    description: str
    enabled: bool


class RolePermissionsResponse(BaseModel):
    role_id: UUID
    role_name: str
    is_system: bool
    permissions: list[RolePermissionItem]


class RolePermissionsUpdate(BaseModel):
    permission_codes: list[str] = Field(default_factory=list)
