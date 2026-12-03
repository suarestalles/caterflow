
from app.db.tenant_session import TenantSession
from app.models.security_audit_log import SecurityAuditLog


def create(
    db: TenantSession,
    audit_log: SecurityAuditLog,
) -> SecurityAuditLog:
    db.add(audit_log)
    db.flush()

    return audit_log
