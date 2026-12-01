
from decimal import Decimal
from uuid import UUID

from sqlalchemy import (
    CheckConstraint,
    ForeignKeyConstraint,
    Integer,
    Numeric,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, foreign, mapped_column, relationship

from app.models.abstract import Abstract
from app.models.tenant_scoped import TenantScoped


class QuoteItem(Abstract, TenantScoped):
    __tablename__ = "quote_items"

    __table_args__ = (
        ForeignKeyConstraint(
            ["tenant_id", "quote_id"],
            ["quotes.tenant_id", "quotes.id"],
            name="fk_quote_items_tenant_quote",
            ondelete="CASCADE",
        ),
        ForeignKeyConstraint(
            ["tenant_id", "product_id"],
            ["products.tenant_id", "products.id"],
            name="fk_quote_items_tenant_product",
            ondelete="RESTRICT",
        ),
        ForeignKeyConstraint(
            ["tenant_id", "menu_id"],
            ["menus.tenant_id", "menus.id"],
            name="fk_quote_items_tenant_menu",
            ondelete="RESTRICT",
        ),
        CheckConstraint(
            "product_id IS NULL OR menu_id IS NULL",
            name="ck_quote_items_single_catalog_source",
        ),
        CheckConstraint(
            "quantity > 0",
            name="quote_item_quantity_positive",
        ),
        CheckConstraint(
            "unit_price >= 0",
            name="quote_item_unit_price_nonnegative",
        ),
        CheckConstraint(
            "total_price >= 0",
            name="quote_item_total_price_nonnegative",
        ),
    )

    quote_id: Mapped[UUID] = mapped_column(nullable=False)
    product_id: Mapped[UUID | None] = mapped_column(nullable=True)
    menu_id: Mapped[UUID | None] = mapped_column(nullable=True)

    name: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    unit: Mapped[str | None] = mapped_column(String(20), nullable=True)

    quantity: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        nullable=False,
    )
    unit_price: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False,
    )
    total_price: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False,
    )

    position: Mapped[int] = mapped_column(
        Integer,
        default=0,
        server_default="0",
        nullable=False,
    )

    quote = relationship(
        "Quote",
        back_populates="items",
        primaryjoin=lambda: (
            (Quote.id == foreign(QuoteItem.quote_id))
            & (Quote.tenant_id == QuoteItem.tenant_id)
        ),
    )

    product = relationship(
        "Product",
        back_populates="quote_items",
        primaryjoin=(
            "and_("
            "foreign(QuoteItem.product_id) == Product.id, "
            "QuoteItem.tenant_id == Product.tenant_id"
            ")"
        ),
        foreign_keys="QuoteItem.product_id",
    )

    menu = relationship(
        "Menu",
        primaryjoin=(
            "and_("
            "foreign(QuoteItem.menu_id) == Menu.id, "
            "QuoteItem.tenant_id == Menu.tenant_id"
            ")"
        ),
        foreign_keys="QuoteItem.menu_id",
    )


from app.models.quote import Quote
