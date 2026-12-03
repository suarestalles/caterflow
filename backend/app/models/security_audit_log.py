
import uuid
from enum import StrEnum

from sqlalchemy import (
    CheckConstraint,
    ForeignKey,
    Index,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.models.abstract import Abstract
from app.models.tenant_scoped import TenantScoped


class SecurityAuditAction(StrEnum):
    TEMPORARY_PASSWORD_RESET = "temporary_password_reset"


class SecurityAuditLog(Abstract, TenantScoped):
    __tablename__ = "security_audit_logs"

    __table_args__ = (
        CheckConstraint(
            "action IN ('temporary_password_reset')",
            name="security_audit_log_action_valid",
        ),
        Index(
            "ix_security_audit_logs_tenant_created_at",
            "tenant_id",
            "created_at",
        ),
        Index(
            "ix_security_audit_logs_tenant_target",
            "tenant_id",
            "target_user_id",
        ),
    )

    actor_user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey(
            "users.id",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )

    target_user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey(
            "users.id",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )

    action: Mapped[str] = mapped_column(
        String(60),
        nullable=False,
    )

    description: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )
