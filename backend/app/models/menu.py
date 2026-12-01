
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.abstract import Abstract
from app.models.tenant_scoped import TenantScoped


class Menu(Abstract, TenantScoped):
    __tablename__ = "menus"

    __table_args__ = (
        UniqueConstraint(
            "tenant_id",
            "id",
            name="uq_menus_tenant_id_id",
        ),
        UniqueConstraint(
            "tenant_id",
            "name",
            name="uq_menus_tenant_name",
        ),
        CheckConstraint(
            "price_per_person >= 0",
            name="ck_menus_price_per_person_nonnegative",
        ),
    )

    name: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )

    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    price_per_person: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False,
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
        server_default=text("true"),
    )

    items = relationship(
        "MenuItem",
        back_populates="menu",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="MenuItem.position",
    )

    tenant = relationship(
        "Tenant",
        back_populates="menus",
    )
