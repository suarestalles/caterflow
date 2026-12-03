
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.models.security_audit_log import SecurityAuditAction


class SecurityAuditLogCreate(BaseModel):
    target_user_id: UUID
    action: SecurityAuditAction
    description: str


class SecurityAuditLogRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    tenant_id: UUID
    actor_user_id: UUID
    target_user_id: UUID
    action: SecurityAuditAction
    description: str
    created_at: datetime
