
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
from app.models.employee import Employee
from app.models.event import Event
from app.models.event_financial_adjustment import EventFinancialAdjustment
from app.models.event_staff_assignment import EventStaffAssignment
from app.models.expense import Expense
from app.models.membership import Membership
from app.models.membership_role import MembershipRole
from app.models.payment_installment import PaymentInstallment
from app.models.payment_schedule import PaymentSchedule
from app.models.permission import Permission
from app.models.quote import Quote
from app.models.role import Role
from app.models.role_permission import RolePermission
from app.models.tenant import Tenant
from app.models.user import User


def create_tenant(db_session: Session, name="Financial Summary Test Tenant"):
    tenant = Tenant(name=f"{name} {uuid4().hex[:8]}")
    db_session.add(tenant)
    db_session.flush()
    return tenant


def create_user(db_session: Session):
    user = User(
        full_name="Test User",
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
        name="Test Role",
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
            session_id=uuid4()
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


def create_event(db_session, tenant, name="Corporate Event"):
    client = Client(
        tenant_id=tenant.id,
        name="Test Client",
        email=f"{uuid4()}@example.com",
    )
    db_session.add(client)
    db_session.flush()

    event = Event(
        tenant_id=tenant.id,
        client_id=client.id,
        name=name,
        starts_at=datetime(2026, 12, 15, 18, tzinfo=UTC),
        ends_at=datetime(2026, 12, 15, 23, tzinfo=UTC),
        guest_count=100,
        status="draft",
        country="ES",
    )
    db_session.add(event)
    db_session.flush()
    return event, client


def create_accepted_quote(db_session, tenant, event, client, amount="1500.00"):
    quote = Quote(
        tenant_id=tenant.id,
        client_id=client.id,
        event_id=event.id,
        quote_number=f"Q-{uuid4().hex[:12]}",
        title="Accepted event proposal",
        status="accepted",
        subtotal=Decimal(amount),
        total_amount=Decimal(amount),
    )
    db_session.add(quote)
    db_session.flush()
    return quote


def create_assignment(
    db_session,
    tenant,
    event,
    *,
    status,
    planned_compensation,
    actual_compensation=None,
):
    employee = Employee(
        tenant_id=tenant.id,
        name=f"Employee {uuid4().hex[:6]}",
        employment_type="employee",
        position="Waiter",
    )
    db_session.add(employee)
    db_session.flush()

    assignment = EventStaffAssignment(
        tenant_id=tenant.id,
        event_id=event.id,
        employee_id=employee.id,
        position="Waiter",
        status=status,
        planned_hours=Decimal("5.00"),
        actual_hours=(
            Decimal("6.00")
            if actual_compensation is not None
            else None
        ),
        compensation_type="hourly",
        compensation_rate=Decimal("15.00"),
        planned_compensation=Decimal(planned_compensation),
        actual_compensation=(
            Decimal(actual_compensation)
            if actual_compensation is not None
            else None
        ),
    )
    db_session.add(assignment)
    db_session.flush()
    return assignment


def create_expense(
    db_session,
    tenant,
    event,
    user,
    amount,
    *,
    category="food",
):
    expense = Expense(
        tenant_id=tenant.id,
        event_id=event.id,
        category=category,
        description=f"Test expense {uuid4().hex[:6]}",
        amount=Decimal(amount),
        incurred_at=date(2026, 12, 15),
        recorded_by_user_id=user.id,
    )
    db_session.add(expense)
    db_session.flush()
    return expense


def create_additional_adjustment(
    db_session,
    tenant,
    event,
    quote,
    user,
    amount="100.00",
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
        amount=Decimal(amount),
        due_date=date(2026, 12, 1),
        status="pending",
    )
    db_session.add(installment)
    db_session.flush()

    adjustment = EventFinancialAdjustment(
        tenant_id=tenant.id,
        event_id=event.id,
        created_installment_id=installment.id,
        adjustment_type="additional",
        amount=Decimal(amount),
        reason="Additional service requested by the client.",
        recorded_by_user_id=user.id,
    )
    db_session.add(adjustment)
    db_session.flush()
    return adjustment


def create_discount_adjustment(
    db_session,
    tenant,
    event,
    user,
    amount="50.00",
):
    adjustment = EventFinancialAdjustment(
        tenant_id=tenant.id,
        event_id=event.id,
        created_installment_id=None,
        adjustment_type="discount",
        amount=Decimal(amount),
        reason="Commercial discount.",
        recorded_by_user_id=user.id,
    )
    db_session.add(adjustment)
    db_session.flush()
    return adjustment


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


def test_financial_summary_calculates_revenue_labor_and_expenses(
    db_session,
    api_client,
):
    client, tenant, user = api_client
    event, customer = create_event(db_session, tenant)

    quote = create_accepted_quote(
        db_session,
        tenant,
        event,
        customer,
        amount="1500.00",
    )

    create_additional_adjustment(
        db_session,
        tenant,
        event,
        quote,
        user,
        amount="100.00",
    )
    create_discount_adjustment(
        db_session,
        tenant,
        event,
        user,
        amount="50.00",
    )

    create_assignment(
        db_session,
        tenant,
        event,
        status="completed",
        planned_compensation="75.00",
        actual_compensation="90.00",
    )
    create_assignment(
        db_session,
        tenant,
        event,
        status="confirmed",
        planned_compensation="75.00",
    )
    create_assignment(
        db_session,
        tenant,
        event,
        status="cancelled",
        planned_compensation="40.00",
    )

    create_expense(
        db_session,
        tenant,
        event,
        user,
        amount="245.00",
        category="food",
    )
    create_expense(
        db_session,
        tenant,
        event,
        user,
        amount="25.00",
        category="transport",
    )

    with client:
        response = client.get(
            f"/api/v1/events/{event.id}/financial-summary"
        )

    assert response.status_code == 200
    body = response.json()

    assert body["event_id"] == str(event.id)

    assert Decimal(body["contracted_revenue"]) == Decimal("1500.00")
    assert Decimal(body["additional_revenue"]) == Decimal("100.00")
    assert Decimal(body["discount_amount"]) == Decimal("50.00")
    assert Decimal(body["final_revenue"]) == Decimal("1550.00")

    assert Decimal(body["realized_labor_cost"]) == Decimal("90.00")
    assert Decimal(body["estimated_labor_cost"]) == Decimal("75.00")

    assert Decimal(body["operational_expenses"]) == Decimal("270.00")
    assert Decimal(body["total_realized_cost"]) == Decimal("360.00")
    assert Decimal(body["total_estimated_cost"]) == Decimal("435.00")

    assert Decimal(body["realized_operating_result"]) == Decimal("1190.00")
    assert Decimal(body["estimated_operating_result"]) == Decimal("1115.00")

    assert len(body["additional_adjustments"]) == 1
    assert body["additional_adjustments"][0]["reason"] == (
        "Additional service requested by the client."
    )
    assert Decimal(
        body["additional_adjustments"][0]["amount"]
    ) == Decimal("100.00")

    assert len(body["discount_adjustments"]) == 1
    assert body["discount_adjustments"][0]["reason"] == (
        "Commercial discount."
    )
    assert Decimal(
        body["discount_adjustments"][0]["amount"]
    ) == Decimal("50.00")


def test_financial_summary_works_without_staff_assignments(
    db_session,
    api_client,
):
    client, tenant, user = api_client
    event, customer = create_event(db_session, tenant)

    create_accepted_quote(
        db_session,
        tenant,
        event,
        customer,
        amount="800.00",
    )
    create_expense(
        db_session,
        tenant,
        event,
        user,
        amount="120.00",
    )

    with client:
        response = client.get(
            f"/api/v1/events/{event.id}/financial-summary"
        )

    assert response.status_code == 200
    body = response.json()

    assert Decimal(body["realized_labor_cost"]) == Decimal("0.00")
    assert Decimal(body["estimated_labor_cost"]) == Decimal("0.00")
    assert Decimal(body["operational_expenses"]) == Decimal("120.00")
    assert Decimal(body["total_realized_cost"]) == Decimal("120.00")
    assert Decimal(body["total_estimated_cost"]) == Decimal("120.00")
    assert Decimal(body["realized_operating_result"]) == Decimal("680.00")
    assert Decimal(body["estimated_operating_result"]) == Decimal("680.00")


def test_financial_summary_without_accepted_quote_returns_null_revenue(
    db_session,
    api_client,
):
    client, tenant, user = api_client
    event, _ = create_event(db_session, tenant)

    create_assignment(
        db_session,
        tenant,
        event,
        status="confirmed",
        planned_compensation="80.00",
    )
    create_expense(
        db_session,
        tenant,
        event,
        user,
        amount="20.00",
    )

    with client:
        response = client.get(
            f"/api/v1/events/{event.id}/financial-summary"
        )

    assert response.status_code == 200
    body = response.json()

    assert body["contracted_revenue"] is None
    assert body["final_revenue"] is None
    assert body["realized_operating_result"] is None
    assert body["estimated_operating_result"] is None

    assert Decimal(body["realized_labor_cost"]) == Decimal("0.00")
    assert Decimal(body["estimated_labor_cost"]) == Decimal("80.00")
    assert Decimal(body["operational_expenses"]) == Decimal("20.00")
    assert Decimal(body["total_realized_cost"]) == Decimal("20.00")
    assert Decimal(body["total_estimated_cost"]) == Decimal("100.00")


def test_financial_summary_without_costs_returns_zero_totals(
    db_session,
    api_client,
):
    client, tenant, customer = api_client
    event, client_record = create_event(db_session, tenant)

    create_accepted_quote(
        db_session,
        tenant,
        event,
        client_record,
        amount="500.00",
    )

    with client:
        response = client.get(
            f"/api/v1/events/{event.id}/financial-summary"
        )

    assert response.status_code == 200
    body = response.json()

    assert Decimal(body["operational_expenses"]) == Decimal("0.00")
    assert Decimal(body["realized_labor_cost"]) == Decimal("0.00")
    assert Decimal(body["estimated_labor_cost"]) == Decimal("0.00")
    assert Decimal(body["total_realized_cost"]) == Decimal("0.00")
    assert Decimal(body["total_estimated_cost"]) == Decimal("0.00")
    assert Decimal(body["realized_operating_result"]) == Decimal("500.00")
    assert Decimal(body["estimated_operating_result"]) == Decimal("500.00")


def test_financial_summary_without_permission_returns_403(db_session):
    client, tenant, _ = api_client_factory(
        db_session,
        permissions=[],
    )
    event, _ = create_event(db_session, tenant)

    try:
        with client:
            response = client.get(
                f"/api/v1/events/{event.id}/financial-summary"
            )

        assert response.status_code == 403
        assert response.json()["detail"] == "Insufficient permissions."
    finally:
        app.dependency_overrides.clear()


def test_financial_summary_does_not_expose_another_tenant_event(
    db_session,
    api_client,
):
    client, tenant, _ = api_client
    other_tenant = create_tenant(
        db_session,
        name="Other Tenant",
    )
    foreign_event, _ = create_event(
        db_session,
        other_tenant,
        name="Foreign Event",
    )

    with client:
        response = client.get(
            f"/api/v1/events/{foreign_event.id}/financial-summary"
        )

    assert response.status_code == 404


def test_financial_summary_for_nonexistent_event_returns_404(api_client):
    client, _, _ = api_client

    with client:
        response = client.get(
            f"/api/v1/events/{uuid4()}/financial-summary"
        )

    assert response.status_code == 404


def test_financial_summary_rejects_multiple_accepted_quotes(
    db_session,
    api_client,
):
    client, tenant, _ = api_client
    event, customer = create_event(db_session, tenant)

    create_accepted_quote(
        db_session,
        tenant,
        event,
        customer,
        amount="1000.00",
    )
    create_accepted_quote(
        db_session,
        tenant,
        event,
        customer,
        amount="1200.00",
    )

    with client:
        response = client.get(
            f"/api/v1/events/{event.id}/financial-summary"
        )

    assert response.status_code == 409
    assert response.json()["detail"] == (
        "Multiple accepted quotes found for this event."
    )
