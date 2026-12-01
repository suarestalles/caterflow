
from decimal import Decimal
from uuid import UUID

from sqlalchemy import (
    CheckConstraint,
    ForeignKeyConstraint,
    Integer,
    Numeric,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.abstract import Abstract
from app.models.tenant_scoped import TenantScoped


class MenuItem(Abstract, TenantScoped):
    __tablename__ = "menu_items"

    __table_args__ = (
        UniqueConstraint(
            "tenant_id",
            "id",
            name="uq_menu_items_tenant_id_id",
        ),
        UniqueConstraint(
            "tenant_id",
            "menu_id",
            "product_id",
            name="uq_menu_items_menu_product",
        ),
        ForeignKeyConstraint(
            ["tenant_id", "menu_id"],
            ["menus.tenant_id", "menus.id"],
            name="fk_menu_items_tenant_menu",
            ondelete="CASCADE",
        ),
        ForeignKeyConstraint(
            ["tenant_id", "product_id"],
            ["products.tenant_id", "products.id"],
            name="fk_menu_items_tenant_product",
            ondelete="RESTRICT",
        ),
        CheckConstraint(
            "quantity_per_person > 0",
            name="ck_menu_items_quantity_positive",
        ),
        CheckConstraint(
            "position >= 0",
            name="ck_menu_items_position_nonnegative",
        ),
    )

    menu_id: Mapped[UUID] = mapped_column(nullable=False)
    product_id: Mapped[UUID] = mapped_column(nullable=False)

    quantity_per_person: Mapped[Decimal] = mapped_column(
        Numeric(10, 3),
        nullable=False,
        default=Decimal("1.000"),
    )

    position: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default="0",
    )

    menu = relationship(
        "Menu",
        back_populates="items",
    )

    product = relationship(
        "Product",
        back_populates="menu_items",
        primaryjoin=(
            "and_("
            "foreign(MenuItem.product_id) == Product.id, "
            "MenuItem.tenant_id == Product.tenant_id"
            ")"
        ),
        foreign_keys="MenuItem.product_id",
    )
