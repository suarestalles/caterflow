from datetime import UTC, datetime

import pytest
from sqlalchemy.exc import IntegrityError

from app.models.client import Client
from app.models.event import Event
from app.models.product import Product
from app.models.quote import Quote
from app.models.quote_item import QuoteItem
from app.models.tenant import Tenant


def create_tenant(db_session, name):
    tenant = Tenant(name=name)
    db_session.add(tenant)
    db_session.flush()
    return tenant


def create_client(db_session, tenant, name):
    client = Client(
        tenant_id=tenant.id,
        name=name,
        email=f"{name.lower().replace(' ', '.')}@example.com",
    )
    db_session.add(client)
    db_session.flush()
    return client


def create_event(db_session, tenant, client, name="Test Event"):
    event = Event(
        tenant_id=tenant.id,
        client_id=client.id,
        name=name,
        starts_at=datetime(2027, 1, 15, 10, tzinfo=UTC),
        ends_at=datetime(2027, 1, 15, 18, tzinfo=UTC),
        guest_count=100,
        status="draft",
    )
    db_session.add(event)
    db_session.flush()
    return event


def create_quote(db_session, tenant, client, **overrides):
    data = {
        "tenant_id": tenant.id,
        "client_id": client.id,
        "quote_number": "Q-000001",
        "title": "Test Quote",
        "subtotal": 100,
        "discount_amount": 0,
        "tax_amount": 0,
        "total_amount": 100,
    }
    data.update(overrides)

    quote = Quote(**data)
    db_session.add(quote)
    db_session.flush()
    return quote


def test_event_rejects_client_from_another_tenant(db_session):
    tenant_a = create_tenant(db_session, "Tenant A")
    tenant_b = create_tenant(db_session, "Tenant B")
    client_b = create_client(db_session, tenant_b, "Client B")

    event = Event(
        tenant_id=tenant_a.id,
        client_id=client_b.id,
        name="Unauthorized Event",
        starts_at=datetime(2027, 1, 15, 10, tzinfo=UTC),
        ends_at=datetime(2027, 1, 15, 18, tzinfo=UTC),
        guest_count=100,
        status="draft",
    )

    db_session.add(event)

    with pytest.raises(IntegrityError):
        db_session.flush()

    db_session.rollback()


def test_quote_rejects_client_from_another_tenant(db_session):
    tenant_a = create_tenant(db_session, "Tenant A")
    tenant_b = create_tenant(db_session, "Tenant B")
    client_b = create_client(db_session, tenant_b, "Client B")

    quote = Quote(
        tenant_id=tenant_a.id,
        client_id=client_b.id,
        quote_number="Q-000001",
        title="Unauthorized Quote",
        subtotal=100,
        discount_amount=0,
        tax_amount=0,
        total_amount=100,
    )

    db_session.add(quote)

    with pytest.raises(IntegrityError):
        db_session.flush()

    db_session.rollback()


def test_quote_rejects_event_from_another_tenant(db_session):
    tenant_a = create_tenant(db_session, "Tenant A")
    tenant_b = create_tenant(db_session, "Tenant B")

    client_a = create_client(db_session, tenant_a, "Client A")
    client_b = create_client(db_session, tenant_b, "Client B")

    event_b = create_event(db_session, tenant_b, client_b)

    quote = Quote(
        tenant_id=tenant_a.id,
        client_id=client_a.id,
        event_id=event_b.id,
        quote_number="Q-000001",
        title="Unauthorized Quote",
        subtotal=100,
        discount_amount=0,
        tax_amount=0,
        total_amount=100,
    )

    db_session.add(quote)

    with pytest.raises(IntegrityError):
        db_session.flush()

    db_session.rollback()


def test_quote_item_rejects_product_from_another_tenant(db_session):
    tenant_a = create_tenant(db_session, "Tenant A")
    tenant_b = create_tenant(db_session, "Tenant B")

    client_a = create_client(db_session, tenant_a, "Client A")
    product_b = Product(
        tenant_id=tenant_b.id,
        name="Product B",
    )
    db_session.add(product_b)
    db_session.flush()

    quote_a = create_quote(db_session, tenant_a, client_a)

    quote_item = QuoteItem(
        tenant_id=tenant_a.id,
        quote_id=quote_a.id,
        product_id=product_b.id,
        name="Unauthorized Product",
        quantity=1,
        unit_price=100,
        total_price=100,
    )

    db_session.add(quote_item)

    with pytest.raises(IntegrityError):
        db_session.flush()

    db_session.rollback()
