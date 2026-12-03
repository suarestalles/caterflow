from datetime import UTC, date, datetime
from decimal import Decimal
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.v1.deps import (
    AuthContext,
    get_auth_context,
    get_current_tenant_db,
)
from app.core.permissions import PermissionCode
from app.db.tenant_session import TenantSession
from app.main import app
from app.models.client import Client
from app.models.event import Event
from app.models.event_financial_adjustment import (
    EventFinancialAdjustment,
)
from app.models.expense import Expense
from app.models.membership import Membership
from app.models.membership_role import MembershipRole
from app.models.payment import Payment
from app.models.payment_installment import PaymentInstallment
from app.models.payment_refund import PaymentRefund
from app.models.payment_schedule import PaymentSchedule
from app.models.permission import Permission
from app.models.quote import Quote
from app.models.role import Role
from app.models.role_permission import RolePermission
from app.models.tenant import Tenant
from app.models.user import User


def create_tenant(db_session: Session):
    tenant = Tenant(name=f"Financial Reports Tenant {uuid4()}")
    db_session.add(tenant)
    db_session.flush()
    return tenant


def create_user(db_session: Session):
    user = User(
        full_name="Financial Reports Test User",
        email=f"{uuid4()}@example.com",
        password_hash="test-password-hash",
        is_active=True,
    )
    db_session.add(user)
    db_session.flush()
    return user


def assign_permissions(
    db_session,
    *,
    tenant,
    membership,
    permission_codes,
):
    role = Role(
        tenant_id=tenant.id,
        name="Financial Reports Test Role",
        is_system=False,
    )
    db_session.add(role)
    db_session.flush()

    db_session.add(
        MembershipRole(
            tenant_id=tenant.id,
            membership_id=membership.id,
            role_id=role.id,
        )
    )

    for permission_code in permission_codes:
        code = permission_code.value
        permission = db_session.scalar(
            select(Permission).where(Permission.code == code)
        )

        if permission is None:
            permission = Permission(
                code=code,
                description=f"Permission {code}",
            )
            db_session.add(permission)
            db_session.flush()

        db_session.add(
            RolePermission(
                tenant_id=tenant.id,
                role_id=role.id,
                permission_id=permission.id,
            )
        )

    db_session.flush()


def api_client_factory(db_session, permissions=None):
    tenant = create_tenant(db_session)
    user = create_user(db_session)

    membership = Membership(
        user_id=user.id,
        tenant_id=tenant.id,
    )
    db_session.add(membership)
    db_session.flush()

    assign_permissions(
        db_session,
        tenant=tenant,
        membership=membership,
        permission_codes=permissions or [],
    )

    def override_auth_context():
        return AuthContext(
            user=user,
            tenant_id=tenant.id,
            session_id=uuid4(),
        )

    def override_tenant_db():
        tenant_db = TenantSession(
            bind=db_session.connection(),
            join_transaction_mode="create_savepoint",
            tenant_id=tenant.id,
        )
        try:
            yield tenant_db
        finally:
            tenant_db.close()

    app.dependency_overrides[get_auth_context] = override_auth_context
    app.dependency_overrides[get_current_tenant_db] = override_tenant_db

    return TestClient(app), tenant, user


@pytest.fixture
def api_client(db_session):
    client, tenant, user = api_client_factory(
        db_session,
        permissions=[PermissionCode.FINANCE_READ],
    )

    try:
        yield client, tenant, user
    finally:
        app.dependency_overrides.clear()


def create_event(db_session, tenant, *, starts_at=None):
    customer = Client(
        tenant_id=tenant.id,
        name="Financial Reports Client",
        email=f"{uuid4()}@example.com",
    )
    db_session.add(customer)
    db_session.flush()

    starts_at = starts_at or datetime(
        2026, 12, 15, 18, tzinfo=UTC
    )

    event = Event(
        tenant_id=tenant.id,
        client_id=customer.id,
        name="Financial Reports Event",
        starts_at=starts_at,
        ends_at=starts_at.replace(hour=23),
        guest_count=100,
        status="draft",
        country="ES",
    )
    db_session.add(event)
    db_session.flush()

    return event, customer


def create_quote(
    db_session,
    tenant,
    event,
    customer,
    *,
    amount="1500.00",
    status="accepted",
):
    quote = Quote(
        tenant_id=tenant.id,
        client_id=customer.id,
        event_id=event.id,
        quote_number=f"Q-{uuid4().hex[:12]}",
        title="Financial Reports Quote",
        status=status,
        subtotal=Decimal(amount),
        total_amount=Decimal(amount),
    )
    db_session.add(quote)
    db_session.flush()
    return quote


def create_expense(
    db_session,
    tenant,
    user,
    *,
    amount="100.00",
    category="food",
    incurred_at=date(2026, 12, 15),
    event_id=None,
):
    expense = Expense(
        tenant_id=tenant.id,
        event_id=event_id,
        category=category,
        description="Financial Reports Expense",
        amount=Decimal(amount),
        incurred_at=incurred_at,
        recorded_by_user_id=user.id,
    )
    db_session.add(expense)
    db_session.flush()
    return expense


def create_payment_context(
    db_session,
    tenant,
    user,
    event,
    quote,
):
    schedule = PaymentSchedule(
        tenant_id=tenant.id,
        event_id=event.id,
        quote_id=quote.id,
        total_amount=quote.total_amount,
        currency="EUR",
        status="active",
    )
    db_session.add(schedule)
    db_session.flush()

    installment = PaymentInstallment(
        tenant_id=tenant.id,
        payment_schedule_id=schedule.id,
        installment_number=1,
        installment_type="fixed",
        percentage=None,
        amount=Decimal("1500.00"),
        due_date=date(2026, 12, 1),
        status="pending",
    )
    db_session.add(installment)
    db_session.flush()

    payment = Payment(
        tenant_id=tenant.id,
        installment_id=installment.id,
        amount=Decimal("500.00"),
        received_at=datetime(2026, 12, 10, 10, tzinfo=UTC),
        payment_method="bank_transfer",
        recorded_by_user_id=user.id,
    )
    db_session.add(payment)
    db_session.flush()

    refund = PaymentRefund(
        tenant_id=tenant.id,
        payment_id=payment.id,
        amount=Decimal("50.00"),
        refunded_at=datetime(2026, 12, 12, 10, tzinfo=UTC),
        refund_method="bank_transfer",
        status="completed",
        reason="Test refund",
        recorded_by_user_id=user.id,
        processed_by_user_id=user.id,
    )
    db_session.add(refund)
    db_session.flush()

    return payment, installment


def test_financial_report_returns_empty_period(
    api_client,
):
    client, _, _ = api_client

    with client:
        response = client.get(
            "/api/v1/finance/reports",
            params={
                "start_date": "2026-12-01",
                "end_date": "2026-12-31",
            },
        )

    assert response.status_code == 200
    body = response.json()

    assert body["start_date"] == "2026-12-01"
    assert body["end_date"] == "2026-12-31"

    assert Decimal(body["summary"]["contracted_revenue"]) == Decimal("0")
    assert Decimal(body["summary"]["received_net"]) == Decimal("0")
    assert Decimal(body["summary"]["expenses_total"]) == Decimal("0")
    assert Decimal(body["summary"]["realized_result"]) == Decimal("0")

    assert body["expenses_by_category"] == []
    assert len(body["monthly_comparison"]) == 1
    assert body["monthly_comparison"][0]["month"] == "2026-12-01"


def test_financial_report_calculates_revenue_adjustments_and_expenses(
    db_session,
    api_client,
):
    client, tenant, user = api_client

    event, customer = create_event(db_session, tenant)
    create_quote(
        db_session,
        tenant,
        event,
        customer,
        amount="1500.00",
    )

    db_session.add(
        EventFinancialAdjustment(
            tenant_id=tenant.id,
            event_id=event.id,
            created_installment_id=None,
            adjustment_type="discount",
            amount=Decimal("50.00"),
            reason="Commercial discount",
            recorded_by_user_id=user.id,
        )
    )

    create_expense(
        db_session,
        tenant,
        user,
        amount="245.00",
        category="food",
        event_id=event.id,
    )
    create_expense(
        db_session,
        tenant,
        user,
        amount="25.00",
        category="transport",
        event_id=event.id,
    )

    with client:
        response = client.get(
            "/api/v1/finance/reports",
            params={
                "start_date": "2026-12-01",
                "end_date": "2026-12-31",
            },
        )

    assert response.status_code == 200, response.text
    body = response.json()
    summary = body["summary"]

    assert Decimal(summary["contracted_revenue"]) == Decimal("1500.00")
    assert Decimal(summary["additional_revenue"]) == Decimal("0.00")
    assert Decimal(summary["discount_amount"]) == Decimal("50.00")
    assert Decimal(summary["adjusted_revenue"]) == Decimal("1450.00")
    assert Decimal(summary["expenses_total"]) == Decimal("270.00")
    assert Decimal(summary["projected_result"]) == Decimal("1180.00")

    categories = {
        item["category"]: item
        for item in body["expenses_by_category"]
    }

    assert Decimal(categories["food"]["amount"]) == Decimal("245.00")
    assert categories["food"]["count"] == 1

    assert Decimal(categories["transport"]["amount"]) == Decimal("25.00")
    assert categories["transport"]["count"] == 1


def test_financial_report_ignores_quotes_that_are_not_accepted(
    db_session,
    api_client,
):
    client, tenant, _ = api_client

    event, customer = create_event(db_session, tenant)
    create_quote(
        db_session,
        tenant,
        event,
        customer,
        amount="900.00",
        status="sent",
    )

    with client:
        response = client.get(
            "/api/v1/finance/reports",
            params={
                "start_date": "2026-12-01",
                "end_date": "2026-12-31",
            },
        )

    assert response.status_code == 200
    summary = response.json()["summary"]

    assert Decimal(summary["contracted_revenue"]) == Decimal("0.00")
    assert Decimal(summary["adjusted_revenue"]) == Decimal("0.00")


def test_financial_report_separates_event_dates_from_cash_dates(
    db_session,
    api_client,
):
    client, tenant, user = api_client

    event, customer = create_event(
        db_session,
        tenant,
        starts_at=datetime(2026, 11, 20, 18, tzinfo=UTC),
    )
    quote = create_quote(
        db_session,
        tenant,
        event,
        customer,
        amount="1200.00",
    )

    create_payment_context(
        db_session,
        tenant,
        user,
        event,
        quote,
    )

    create_expense(
        db_session,
        tenant,
        user,
        amount="80.00",
        category="food",
        incurred_at=date(2026, 12, 5),
        event_id=event.id,
    )

    with client:
        response = client.get(
            "/api/v1/finance/reports",
            params={
                "start_date": "2026-12-01",
                "end_date": "2026-12-31",
            },
        )

    assert response.status_code == 200, response.text
    summary = response.json()["summary"]

    # O evento ocorreu em novembro, então sua receita não entra
    # no relatório de dezembro.
    assert Decimal(summary["contracted_revenue"]) == Decimal("0.00")

    # O recebimento e o reembolso ocorreram em dezembro.
    assert Decimal(summary["received_gross"]) == Decimal("500.00")
    assert Decimal(summary["refunded_amount"]) == Decimal("50.00")
    assert Decimal(summary["received_net"]) == Decimal("450.00")

    # A despesa também ocorreu em dezembro.
    assert Decimal(summary["expenses_total"]) == Decimal("80.00")


def test_financial_report_groups_monthly_comparison(
    db_session,
    api_client,
):
    client, tenant, user = api_client

    december_event, december_customer = create_event(
        db_session,
        tenant,
        starts_at=datetime(2026, 12, 15, 18, tzinfo=UTC),
    )
    create_quote(
        db_session,
        tenant,
        december_event,
        december_customer,
        amount="1000.00",
    )

    january_event, january_customer = create_event(
        db_session,
        tenant,
        starts_at=datetime(2027, 1, 15, 18, tzinfo=UTC),
    )
    create_quote(
        db_session,
        tenant,
        january_event,
        january_customer,
        amount="2000.00",
    )

    create_expense(
        db_session,
        tenant,
        user,
        amount="100.00",
        category="food",
        incurred_at=date(2026, 12, 10),
    )
    create_expense(
        db_session,
        tenant,
        user,
        amount="200.00",
        category="transport",
        incurred_at=date(2027, 1, 10),
    )

    with client:
        response = client.get(
            "/api/v1/finance/reports",
            params={
                "start_date": "2026-12-01",
                "end_date": "2027-01-31",
            },
        )

    assert response.status_code == 200, response.text
    monthly = response.json()["monthly_comparison"]

    assert len(monthly) == 2

    december = monthly[0]
    january = monthly[1]

    assert december["month"] == "2026-12-01"
    assert Decimal(december["contracted_revenue"]) == Decimal("1000.00")
    assert Decimal(december["expenses_total"]) == Decimal("100.00")
    assert Decimal(december["projected_result"]) == Decimal("900.00")

    assert january["month"] == "2027-01-01"
    assert Decimal(january["contracted_revenue"]) == Decimal("2000.00")
    assert Decimal(january["expenses_total"]) == Decimal("200.00")
    assert Decimal(january["projected_result"]) == Decimal("1800.00")


def test_financial_report_rejects_invalid_date_range(
    api_client,
):
    client, _, _ = api_client

    with client:
        response = client.get(
            "/api/v1/finance/reports",
            params={
                "start_date": "2026-12-31",
                "end_date": "2026-12-01",
            },
        )

    assert response.status_code == 422
    assert response.json()["detail"] == (
        "start_date must be before or equal to end_date"
    )


def test_financial_report_requires_finance_read_permission(
    db_session,
):
    client, _, _ = api_client_factory(
        db_session,
        permissions=[],
    )

    try:
        with client:
            response = client.get(
                "/api/v1/finance/reports",
                params={
                    "start_date": "2026-12-01",
                    "end_date": "2026-12-31",
                },
            )

        assert response.status_code == 403
    finally:
        app.dependency_overrides.clear()


def test_financial_report_does_not_include_other_tenant_expenses(
    db_session,
    api_client,
):
    client, _, _ = api_client

    other_tenant = create_tenant(db_session)
    other_user = create_user(db_session)

    create_expense(
        db_session,
        other_tenant,
        other_user,
        amount="999.00",
        category="food",
        incurred_at=date(2026, 12, 15),
    )

    with client:
        response = client.get(
            "/api/v1/finance/reports",
            params={
                "start_date": "2026-12-01",
                "end_date": "2026-12-31",
            },
        )

    assert response.status_code == 200
    summary = response.json()["summary"]

    assert Decimal(summary["expenses_total"]) == Decimal("0.00")
    assert response.json()["expenses_by_category"] == []