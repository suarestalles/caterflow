
from uuid import UUID

from app.db.tenant_session import TenantSession
from app.models.security_audit_log import SecurityAuditLog
from app.repositories import security_audit_logs
from app.schemas.security_audit_log import SecurityAuditLogCreate


def record(
    db: TenantSession,
    data: SecurityAuditLogCreate,
    recorded_by_user_id: UUID,
) -> SecurityAuditLog:
    description = data.description.strip()

    if not description:
        raise ValueError("Audit description cannot be empty.")

    audit_log = SecurityAuditLog(
        tenant_id=db.tenant_id,
        actor_user_id=recorded_by_user_id,
        target_user_id=data.target_user_id,
        action=data.action.value,
        description=description,
    )

    return security_audit_logs.create(db, audit_log)
