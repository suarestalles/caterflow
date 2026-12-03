from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.menu import Menu
from app.models.menu_item import MenuItem
from app.models.product import Product
from app.repositories.menus import (
    archive_menu as repository_archive_menu,
)
from app.repositories.menus import (
    create_menu as repository_create_menu,
)
from app.repositories.menus import (
    get_menu_by_id,
    get_menu_by_name,
    list_menus,
    replace_menu_items,
)
from app.repositories.menus import (
    restore_menu as repository_restore_menu,
)
from app.repositories.menus import (
    update_menu as repository_update_menu,
)


class MenuNotFoundError(Exception):
    pass


class MenuAlreadyExistsError(Exception):
    pass


class InvalidMenuDataError(Exception):
    pass


class MenuAlreadyArchivedError(Exception):
    pass


class MenuAlreadyActiveError(Exception):
    pass


def _validate_menu_name(
    db: Session,
    *,
    name: str,
    exclude_id: UUID | None = None,
) -> None:
    existing = get_menu_by_name(
        db,
        name=name,
        exclude_id=exclude_id,
    )

    if existing:
        raise MenuAlreadyExistsError("A menu with this name already exists.")


def _validate_products(
    db: Session,
    *,
    product_ids: list[UUID],
) -> None:
    if not product_ids:
        raise InvalidMenuDataError("A menu must contain at least one product.")

    if len(product_ids) != len(set(product_ids)):
        raise InvalidMenuDataError("A product can only appear once in a menu.")

    query = select(Product.id).where(
        Product.id.in_(product_ids),
        Product.is_active.is_(True),
    )

    found_ids = set(db.scalars(query).all())

    if found_ids != set(product_ids):
        raise InvalidMenuDataError("One or more products do not exist or are inactive.")


def _build_menu_items(
    db: Session,
    *,
    items: list,
) -> list[MenuItem]:
    def get_value(item, field):
        if isinstance(item, dict):
            return item[field]
        return getattr(item, field)

    product_ids = [get_value(item, "product_id") for item in items]

    _validate_products(
        db,
        product_ids=product_ids,
    )

    return [
        MenuItem(
            tenant_id=db.tenant_id,
            product_id=get_value(item, "product_id"),
            quantity_per_person=get_value(
                item,
                "quantity_per_person",
            ),
            position=get_value(item, "position"),
        )
        for item in items
    ]


def create_menu(
    db: Session,
    *,
    data: dict,
) -> Menu:
    try:
        _validate_menu_name(
            db,
            name=data["name"],
        )

        items_data = data.pop("items")
        menu_items = _build_menu_items(
            db,
            items=items_data,
        )

        menu = repository_create_menu(
            db,
            data={
                **data,
                "tenant_id": db.tenant_id,
            },
        )

        replace_menu_items(
            db,
            menu=menu,
            items=menu_items,
        )

        db.commit()
        db.refresh(menu)

        return get_menu_by_id(
            db,
            menu_id=menu.id,
        )

    except Exception:
        db.rollback()
        raise


def get_menu(
    db: Session,
    *,
    menu_id: UUID,
) -> Menu:
    menu = get_menu_by_id(
        db,
        menu_id=menu_id,
    )

    if not menu:
        raise MenuNotFoundError("Menu not found.")

    return menu


def get_menus(
    db: Session,
    *,
    offset: int = 0,
    limit: int = 20,
    search: str | None = None,
    is_active: bool | None = True,
) -> tuple[list[Menu], int]:
    return list_menus(
        db,
        offset=offset,
        limit=limit,
        search=search,
        is_active=is_active,
    )


def update_menu(
    db: Session,
    *,
    menu_id: UUID,
    data: dict,
) -> Menu:
    try:
        menu = get_menu(db, menu_id=menu_id)

        if "name" in data and data["name"] is not None:
            _validate_menu_name(
                db,
                name=data["name"],
                exclude_id=menu.id,
            )

        repository_update_menu(
            db,
            menu=menu,
            data=data,
        )

        db.commit()
        db.refresh(menu)

        return get_menu_by_id(
            db,
            menu_id=menu.id,
        )

    except Exception:
        db.rollback()
        raise


def update_menu_items(
    db: Session,
    *,
    menu_id: UUID,
    items: list,
) -> Menu:
    try:
        menu = get_menu(db, menu_id=menu_id)

        menu_items = _build_menu_items(
            db,
            items=items,
        )

        replace_menu_items(
            db,
            menu=menu,
            items=menu_items,
        )

        db.commit()
        db.refresh(menu)

        return get_menu_by_id(
            db,
            menu_id=menu.id,
        )

    except Exception:
        db.rollback()
        raise


def archive_menu(
    db: Session,
    *,
    menu_id: UUID,
) -> Menu:
    try:
        menu = get_menu(db, menu_id=menu_id)

        repository_archive_menu(
            db,
            menu=menu,
        )

        db.commit()
        db.refresh(menu)

        return menu

    except Exception:
        db.rollback()
        raise


def restore_menu(
    db: Session,
    *,
    menu_id: UUID,
) -> Menu:
    try:
        menu = get_menu_by_id(
            db,
            menu_id=menu_id,
            include_inactive=True,
        )

        if not menu:
            raise MenuNotFoundError("Menu not found.")

        if menu.is_active:
            raise MenuAlreadyActiveError("Menu is already active.")

        _validate_menu_name(
            db,
            name=menu.name,
            exclude_id=menu.id,
        )

        repository_restore_menu(
            db,
            menu=menu,
        )

        db.commit()
        db.refresh(menu)

        return menu

    except Exception:
        db.rollback()
        raise
