
from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models.menu import Menu
from app.models.menu_item import MenuItem


def get_menu_by_id(
    db: Session,
    *,
    menu_id: UUID,
    include_inactive: bool = False,
) -> Menu | None:
    query = (
        select(Menu)
        .options(
            selectinload(Menu.items).selectinload(MenuItem.product)
        )
        .where(Menu.id == menu_id)
    )

    if not include_inactive:
        query = query.where(Menu.is_active.is_(True))

    return db.scalar(query)


def get_menu_by_name(
    db: Session,
    *,
    name: str,
    exclude_id: UUID | None = None,
) -> Menu | None:
    query = select(Menu).where(
        func.lower(Menu.name) == name.strip().lower()
    )

    if exclude_id is not None:
        query = query.where(Menu.id != exclude_id)

    return db.scalar(query)


def list_menus(
    db: Session,
    *,
    offset: int = 0,
    limit: int = 20,
    search: str | None = None,
    is_active: bool | None = True,
) -> tuple[list[Menu], int]:
    query = select(Menu)

    if is_active is not None:
        query = query.where(Menu.is_active.is_(is_active))

    if search:
        term = f"%{search.strip()}%"
        query = query.where(
            or_(
                Menu.name.ilike(term),
                Menu.description.ilike(term),
            )
        )

    count_query = select(func.count()).select_from(
        query.order_by(None).subquery()
    )

    total = db.scalar(count_query) or 0

    query = (
        query
        .options(
            selectinload(Menu.items).selectinload(MenuItem.product)
        )
        .order_by(Menu.name.asc())
        .offset(offset)
        .limit(limit)
    )

    items = list(db.scalars(query).unique().all())

    return items, total


def create_menu(
    db: Session,
    *,
    data: dict,
) -> Menu:
    menu = Menu(**data)

    db.add(menu)
    db.flush()

    return menu


def update_menu(
    db: Session,
    *,
    menu: Menu,
    data: dict,
) -> Menu:
    for field, value in data.items():
        setattr(menu, field, value)

    db.flush()

    return menu


def replace_menu_items(
    db: Session,
    *,
    menu: Menu,
    items: list[MenuItem],
) -> Menu:
    menu.items.clear()
    menu.items.extend(items)

    db.flush()

    return menu


def archive_menu(
    db: Session,
    *,
    menu: Menu,
) -> Menu:
    menu.is_active = False
    db.flush()

    return menu


def restore_menu(
    db: Session,
    *,
    menu: Menu,
) -> Menu:
    menu.is_active = True
    db.flush()

    return menu
