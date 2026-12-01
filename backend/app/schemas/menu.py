
from decimal import Decimal
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)

from app.schemas.product import ProductResponse


class MenuItemBase(BaseModel):
    product_id: UUID
    quantity_per_person: Decimal = Field(
        default=Decimal("1.000"),
        gt=0,
        max_digits=10,
        decimal_places=3,
    )
    position: int = Field(default=0, ge=0)


class MenuItemCreate(MenuItemBase):
    pass


class MenuItemResponse(MenuItemBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    product: ProductResponse


class MenuBase(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: str | None = None
    price_per_person: Decimal = Field(
        ge=0,
        max_digits=12,
        decimal_places=2,
    )

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Menu name cannot be empty.")
        return value


class MenuCreate(MenuBase):
    items: list[MenuItemCreate] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_unique_products(self):
        product_ids = [item.product_id for item in self.items]

        if len(product_ids) != len(set(product_ids)):
            raise ValueError("A product can only appear once in a menu.")

        return self


class MenuUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    price_per_person: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=12,
        decimal_places=2,
    )

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        if value is None:
            return value

        value = value.strip()
        if not value:
            raise ValueError("Menu name cannot be empty.")

        return value


class MenuItemsReplace(BaseModel):
    model_config = ConfigDict(extra="forbid")

    items: list[MenuItemCreate] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_unique_products(self):
        product_ids = [item.product_id for item in self.items]

        if len(product_ids) != len(set(product_ids)):
            raise ValueError("A product can only appear once in a menu.")

        return self


class MenuResponse(MenuBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    is_active: bool
    items: list[MenuItemResponse]


class MenuListResponse(BaseModel):
    items: list[MenuResponse]
    total: int
    offset: int
    limit: int
