
from decimal import Decimal
from uuid import uuid4

import pytest
from sqlalchemy.orm import Session

from app.core.permissions import PermissionCode
from app.models.product import Product
from app.models.tenant import Tenant
from tests.test_client_api import api_client_factory


MENU_PERMISSIONS = [
    PermissionCode.MENUS_READ,
    PermissionCode.MENUS_CREATE,
    PermissionCode.MENUS_UPDATE,
    PermissionCode.MENUS_ARCHIVE,
    PermissionCode.MENUS_RESTORE,
]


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


def menu_payload(product_id, **overrides):
    data = {
        "name": f"Menu {uuid4().hex[:8]}",
        "description": "Menu description",
        "price_per_person": "25.00",
        "items": [
            {
                "product_id": str(product_id),
                "quantity_per_person": "1.000",
                "position": 0,
            }
        ],
    }
    data.update(overrides)
    return data


def test_create_menu_api(db_session, api_client_factory):
    client, tenant, _ = api_client_factory(MENU_PERMISSIONS)
    product = create_persisted_product(db_session, tenant)

    with client:
        response = client.post(
            "/api/v1/menus/",
            json=menu_payload(product.id, name="Corporate Menu"),
        )

    assert response.status_code == 201
    body = response.json()

    assert body["name"] == "Corporate Menu"
    assert body["price_per_person"] == "25.00"
    assert body["is_active"] is True
    assert len(body["items"]) == 1
    assert body["items"][0]["product_id"] == str(product.id)


def test_create_menu_api_rejects_duplicate_name(
    db_session,
    api_client_factory,
):
    client, tenant, _ = api_client_factory(MENU_PERMISSIONS)
    product = create_persisted_product(db_session, tenant)

    with client:
        first = client.post(
            "/api/v1/menus/",
            json=menu_payload(product.id, name="Corporate Menu"),
        )

        second = client.post(
            "/api/v1/menus/",
            json=menu_payload(product.id, name="corporate menu"),
        )

    assert first.status_code == 201
    assert second.status_code == 409


def test_create_menu_api_rejects_inactive_product(
    db_session,
    api_client_factory,
):
    client, tenant, _ = api_client_factory(MENU_PERMISSIONS)
    product = create_persisted_product(
        db_session,
        tenant,
        is_active=False,
    )

    with client:
        response = client.post(
            "/api/v1/menus/",
            json=menu_payload(product.id),
        )

    assert response.status_code == 422


def test_list_menus_api(db_session, api_client_factory):
    client, tenant, _ = api_client_factory(MENU_PERMISSIONS)
    product = create_persisted_product(db_session, tenant)

    with client:
        first = client.post(
            "/api/v1/menus/",
            json=menu_payload(product.id, name="Corporate Menu"),
        )
        second = client.post(
            "/api/v1/menus/",
            json=menu_payload(product.id, name="Wedding Menu"),
        )

        response = client.get(
            "/api/v1/menus/",
            params={"search": "Corporate"},
        )

    assert first.status_code == 201
    assert second.status_code == 201
    assert response.status_code == 200

    body = response.json()
    assert body["total"] == 1
    assert len(body["items"]) == 1
    assert body["items"][0]["name"] == "Corporate Menu"


def test_list_menus_api_filters_inactive(
    db_session,
    api_client_factory,
):
    client, tenant, _ = api_client_factory(MENU_PERMISSIONS)
    product = create_persisted_product(db_session, tenant)

    with client:
        created = client.post(
            "/api/v1/menus/",
            json=menu_payload(product.id),
        )
        menu_id = created.json()["id"]

        archived = client.post(
            f"/api/v1/menus/{menu_id}/archive",
        )

        response = client.get(
            "/api/v1/menus/",
            params={"status": "inactive"},
        )

    assert created.status_code == 201
    assert archived.status_code == 200
    assert response.status_code == 200

    body = response.json()
    assert body["total"] == 1
    assert body["items"][0]["is_active"] is False


def test_get_menu_api(db_session, api_client_factory):
    client, tenant, _ = api_client_factory(MENU_PERMISSIONS)
    product = create_persisted_product(db_session, tenant)

    with client:
        created = client.post(
            "/api/v1/menus/",
            json=menu_payload(product.id),
        )
        menu_id = created.json()["id"]

        response = client.get(f"/api/v1/menus/{menu_id}")

    assert created.status_code == 201
    assert response.status_code == 200
    assert response.json()["id"] == menu_id


def test_get_menu_api_returns_404_for_missing_menu(
    db_session,
    api_client_factory,
):
    client, _, _ = api_client_factory(MENU_PERMISSIONS)

    with client:
        response = client.get(f"/api/v1/menus/{uuid4()}")

    assert response.status_code == 404


def test_update_menu_api(db_session, api_client_factory):
    client, tenant, _ = api_client_factory(MENU_PERMISSIONS)
    product = create_persisted_product(db_session, tenant)

    with client:
        created = client.post(
            "/api/v1/menus/",
            json=menu_payload(product.id),
        )
        menu_id = created.json()["id"]

        response = client.patch(
            f"/api/v1/menus/{menu_id}",
            json={
                "name": "Updated Menu",
                "price_per_person": "35.00",
            },
        )

    assert created.status_code == 201
    assert response.status_code == 200
    assert response.json()["name"] == "Updated Menu"
    assert response.json()["price_per_person"] == "35.00"


def test_update_menu_items_api(db_session, api_client_factory):
    client, tenant, _ = api_client_factory(MENU_PERMISSIONS)
    product_a = create_persisted_product(db_session, tenant)
    product_b = create_persisted_product(db_session, tenant)

    with client:
        created = client.post(
            "/api/v1/menus/",
            json=menu_payload(product_a.id),
        )
        menu_id = created.json()["id"]

        response = client.put(
            f"/api/v1/menus/{menu_id}/items",
            json={
                "items": [
                    {
                        "product_id": str(product_b.id),
                        "quantity_per_person": "2.000",
                        "position": 0,
                    }
                ]
            },
        )

    assert created.status_code == 201
    assert response.status_code == 200
    assert len(response.json()["items"]) == 1
    assert response.json()["items"][0]["product_id"] == str(product_b.id)


def test_archive_menu_api(db_session, api_client_factory):
    client, tenant, _ = api_client_factory(MENU_PERMISSIONS)
    product = create_persisted_product(db_session, tenant)

    with client:
        created = client.post(
            "/api/v1/menus/",
            json=menu_payload(product.id),
        )
        menu_id = created.json()["id"]

        response = client.post(
            f"/api/v1/menus/{menu_id}/archive",
        )

        detail_response = client.get(
            f"/api/v1/menus/{menu_id}",
        )

    assert created.status_code == 201
    assert response.status_code == 200
    assert response.json()["is_active"] is False
    assert detail_response.status_code == 404


def test_restore_menu_api(
    api_client_factory,
    db_session,
):
    client, tenant, _ = api_client_factory(MENU_PERMISSIONS)

    product = create_persisted_product(db_session, tenant)

    with client:
        create_response = client.post(
            "/api/v1/menus/",
            json=menu_payload(product.id),
        )

        assert create_response.status_code == 201
        menu_id = create_response.json()["id"]

        archive_response = client.post(
            f"/api/v1/menus/{menu_id}/archive"
        )

        assert archive_response.status_code == 200
        assert archive_response.json()["is_active"] is False

        restore_response = client.post(
            f"/api/v1/menus/{menu_id}/restore"
        )

    assert restore_response.status_code == 200
    assert restore_response.json()["is_active"] is True


def test_restore_active_menu_returns_409(
    api_client_factory,
    db_session,
):
    client, tenant, _ = api_client_factory(MENU_PERMISSIONS)

    product = create_persisted_product(db_session, tenant)

    with client:
        create_response = client.post(
            "/api/v1/menus/",
            json=menu_payload(product.id),
        )

        menu_id = create_response.json()["id"]

        response = client.post(
            f"/api/v1/menus/{menu_id}/restore"
        )

    assert response.status_code == 409


def test_restore_menu_returns_404_for_missing_menu(
    api_client_factory,
):
    client, _, _ = api_client_factory(MENU_PERMISSIONS)

    with client:
        response = client.post(
            f"/api/v1/menus/{uuid4()}/restore"
        )

    assert response.status_code == 404