
from decimal import Decimal
from uuid import uuid4

import pytest
from sqlalchemy.orm import Session

from app.db.tenant_session import TenantSession
from app.models.menu import Menu
from app.models.product import Product
from app.models.tenant import Tenant
from app.services.menus import (
    InvalidMenuDataError,
    MenuAlreadyActiveError,
    MenuAlreadyExistsError,
    MenuNotFoundError,
    archive_menu,
    create_menu,
    get_menu,
    get_menus,
    restore_menu,
    update_menu,
    update_menu_items,
)


def create_persisted_product(
    db_session: Session,
    tenant: Tenant,
    **overrides,
) -> Product:
    data = {
        "tenant_id": tenant.id,
        "name": f"Product {uuid4().hex[:8]}",
        "description": "Existing product",
        "type": "product",
        "unit": "unit",
        "sku": f"SKU-{uuid4().hex[:8].upper()}",
        "sale_price": 25.90,
        "cost_price": 12.50,
        "is_active": True,
    }
    data.update(overrides)

    product = Product(**data)
    db_session.add(product)
    db_session.flush()
    return product


def create_tenant_session(
    db_session: Session,
    tenant: Tenant,
) -> TenantSession:
    return TenantSession(
        bind=db_session.connection(),
        join_transaction_mode="create_savepoint",
        tenant_id=tenant.id,
    )


def menu_item_data(product_id, position=0):
    return {
        "product_id": product_id,
        "quantity_per_person": Decimal("1.000"),
        "position": position,
    }


def test_create_menu_success(db_session, tenant_factory):
    tenant = tenant_factory()
    product = create_persisted_product(db_session, tenant)
    db = create_tenant_session(db_session, tenant)

    menu = create_menu(
        db,
        data={
            "name": "Menu Corporate",
            "description": "Corporate menu",
            "price_per_person": Decimal("25.00"),
            "items": [menu_item_data(product.id)],
        },
    )

    assert menu.id is not None
    assert menu.tenant_id == tenant.id
    assert menu.name == "Menu Corporate"
    assert menu.price_per_person == Decimal("25.00")
    assert len(menu.items) == 1
    assert menu.items[0].product_id == product.id


def test_create_menu_with_empty_items_fails(
    db_session,
    tenant_factory,
):
    tenant = tenant_factory()
    db = create_tenant_session(db_session, tenant)

    with pytest.raises(InvalidMenuDataError):
        create_menu(
            db,
            data={
                "name": "Empty Menu",
                "description": None,
                "price_per_person": Decimal("20.00"),
                "items": [],
            },
        )


def test_create_menu_with_duplicate_products_fails(
    db_session,
    tenant_factory,
):
    tenant = tenant_factory()
    product = create_persisted_product(db_session, tenant)
    db = create_tenant_session(db_session, tenant)

    with pytest.raises(InvalidMenuDataError):
        create_menu(
            db,
            data={
                "name": "Duplicate Menu",
                "description": None,
                "price_per_person": Decimal("20.00"),
                "items": [
                    menu_item_data(product.id, 0),
                    menu_item_data(product.id, 1),
                ],
            },
        )


def test_create_menu_with_inactive_product_fails(
    db_session,
    tenant_factory,
):
    tenant = tenant_factory()
    product = create_persisted_product(
        db_session,
        tenant,
        is_active=False,
    )
    db = create_tenant_session(db_session, tenant)

    with pytest.raises(InvalidMenuDataError):
        create_menu(
            db,
            data={
                "name": "Inactive Product Menu",
                "description": None,
                "price_per_person": Decimal("20.00"),
                "items": [menu_item_data(product.id)],
            },
        )


def test_create_menu_with_product_from_another_tenant_fails(
    db_session,
    tenant_factory,
):
    tenant = tenant_factory()
    another_tenant = tenant_factory()

    product = create_persisted_product(
        db_session,
        another_tenant,
    )
    db = create_tenant_session(db_session, tenant)

    with pytest.raises(InvalidMenuDataError):
        create_menu(
            db,
            data={
                "name": "Foreign Product Menu",
                "description": None,
                "price_per_person": Decimal("20.00"),
                "items": [menu_item_data(product.id)],
            },
        )


def test_create_menu_with_duplicate_name_fails(
    db_session,
    tenant_factory,
):
    tenant = tenant_factory()
    product = create_persisted_product(db_session, tenant)
    db = create_tenant_session(db_session, tenant)

    create_menu(
        db,
        data={
            "name": "Menu Corporate",
            "description": None,
            "price_per_person": Decimal("25.00"),
            "items": [menu_item_data(product.id)],
        },
    )

    with pytest.raises(MenuAlreadyExistsError):
        create_menu(
            db,
            data={
                "name": "menu corporate",
                "description": None,
                "price_per_person": Decimal("30.00"),
                "items": [menu_item_data(product.id)],
            },
        )


def test_get_menu_not_found(db_session, tenant_factory):
    tenant = tenant_factory()
    db = create_tenant_session(db_session, tenant)

    with pytest.raises(MenuNotFoundError):
        get_menu(db, menu_id=uuid4())


def test_update_menu_success(db_session, tenant_factory):
    tenant = tenant_factory()
    product = create_persisted_product(db_session, tenant)
    db = create_tenant_session(db_session, tenant)

    menu = create_menu(
        db,
        data={
            "name": "Original Menu",
            "description": None,
            "price_per_person": Decimal("20.00"),
            "items": [menu_item_data(product.id)],
        },
    )

    updated = update_menu(
        db,
        menu_id=menu.id,
        data={
            "name": "Updated Menu",
            "price_per_person": Decimal("35.00"),
        },
    )

    assert updated.name == "Updated Menu"
    assert updated.price_per_person == Decimal("35.00")


def test_update_menu_items_success(db_session, tenant_factory):
    tenant = tenant_factory()
    product_a = create_persisted_product(db_session, tenant)
    product_b = create_persisted_product(db_session, tenant)
    db = create_tenant_session(db_session, tenant)

    menu = create_menu(
        db,
        data={
            "name": "Menu Items Test",
            "description": None,
            "price_per_person": Decimal("20.00"),
            "items": [menu_item_data(product_a.id)],
        },
    )

    updated = update_menu_items(
        db,
        menu_id=menu.id,
        items=[
            menu_item_data(product_b.id),
        ],
    )

    assert len(updated.items) == 1
    assert updated.items[0].product_id == product_b.id


def test_update_menu_items_with_duplicate_products_fails(
    db_session,
    tenant_factory,
):
    tenant = tenant_factory()
    product = create_persisted_product(db_session, tenant)
    db = create_tenant_session(db_session, tenant)

    menu = create_menu(
        db,
        data={
            "name": "Menu Duplicate Items",
            "description": None,
            "price_per_person": Decimal("20.00"),
            "items": [menu_item_data(product.id)],
        },
    )

    with pytest.raises(InvalidMenuDataError):
        update_menu_items(
            db,
            menu_id=menu.id,
            items=[
                menu_item_data(product.id, 0),
                menu_item_data(product.id, 1),
            ],
        )


def test_archive_menu_success(db_session, tenant_factory):
    tenant = tenant_factory()
    product = create_persisted_product(db_session, tenant)
    db = create_tenant_session(db_session, tenant)

    menu = create_menu(
        db,
        data={
            "name": "Menu To Archive",
            "description": None,
            "price_per_person": Decimal("20.00"),
            "items": [menu_item_data(product.id)],
        },
    )

    archived = archive_menu(db, menu_id=menu.id)

    assert archived.is_active is False


def test_restore_menu_success(db_session, tenant_factory):
    tenant = tenant_factory()
    product = create_persisted_product(db_session, tenant)
    db = create_tenant_session(db_session, tenant)

    menu = create_menu(
        db,
        data={
            "name": "Menu To Restore",
            "description": None,
            "price_per_person": Decimal("20.00"),
            "items": [menu_item_data(product.id)],
        },
    )

    archive_menu(db, menu_id=menu.id)
    restored = restore_menu(db, menu_id=menu.id)

    assert restored.is_active is True


def test_restore_active_menu_fails(db_session, tenant_factory):
    tenant = tenant_factory()
    product = create_persisted_product(db_session, tenant)
    db = create_tenant_session(db_session, tenant)

    menu = create_menu(
        db,
        data={
            "name": "Already Active Menu",
            "description": None,
            "price_per_person": Decimal("20.00"),
            "items": [menu_item_data(product.id)],
        },
    )

    with pytest.raises(MenuAlreadyActiveError):
        restore_menu(db, menu_id=menu.id)


def test_get_menus_filters_and_paginates(
    db_session,
    tenant_factory,
):
    tenant = tenant_factory()
    product = create_persisted_product(db_session, tenant)
    db = create_tenant_session(db_session, tenant)

    create_menu(
        db,
        data={
            "name": "Corporate Menu",
            "description": None,
            "price_per_person": Decimal("20.00"),
            "items": [menu_item_data(product.id)],
        },
    )

    create_menu(
        db,
        data={
            "name": "Wedding Menu",
            "description": None,
            "price_per_person": Decimal("35.00"),
            "items": [menu_item_data(product.id)],
        },
    )

    items, total = get_menus(
        db,
        search="Corporate",
        offset=0,
        limit=10,
        is_active=True,
    )

    assert total == 1
    assert len(items) == 1
    assert items[0].name == "Corporate Menu"
