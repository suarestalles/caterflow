from datetime import UTC, datetime
from decimal import Decimal
from uuid import uuid4

from app.core.permissions import PermissionCode
from app.models.client import Client
from app.models.employee import Employee
from app.models.event import Event


def create_quote_payload(client_id):
    return {
        "client_id": str(client_id),
        "title": "Corporate Catering",
        "description": "Complete catering service",
        "discount_amount": "20.00",
        "tax_amount": "10.00",
        "items": [
            {
                "name": "Buffet",
                "description": "Complete buffet",
                "quantity": "2",
                "unit_price": "100.00",
                "position": 0,
            },
            {
                "name": "Waiter",
                "quantity": "2",
                "unit_price": "50.00",
                "position": 1,
            },
        ],
    }


def accepted_event_payload():
    return {
        "starts_at": "2027-01-15T10:00:00+01:00",
        "ends_at": "2027-01-15T18:00:00+01:00",
        "guest_count": 100,
        "address_line": "Calle de Ejemplo, 123",
        "address_line_2": "Local 2",
        "postal_code": "46001",
        "city": "Valencia",
        "province": "Valencia",
        "country": "ES",
    }


def test_complete_mvp_operational_and_financial_workflow(
    db_session,
    api_client_factory,
):
    """
    Validate the main CaterFlow workflow:

    Client -> Quote -> Acceptance -> Event -> Staff -> Expense
    -> Expense Payment -> Financial Summary.
    """
    client, tenant, _ = api_client_factory(
        permission_codes=[
            PermissionCode.QUOTES_READ,
            PermissionCode.QUOTES_CREATE,
            PermissionCode.QUOTES_UPDATE,
            PermissionCode.QUOTES_SEND,
            PermissionCode.EVENTS_READ,
            PermissionCode.STAFF_READ,
            PermissionCode.STAFF_ASSIGN,
            PermissionCode.FINANCE_READ,
            PermissionCode.FINANCE_EXPENSES_MANAGE,
        ],
    )

    customer = Client(
        tenant_id=tenant.id,
        name="MVP Workflow Customer",
        email=f"{uuid4()}@example.com",
    )
    db_session.add(customer)
    db_session.flush()

    employee = Employee(
        tenant_id=tenant.id,
        name="MVP Workflow Employee",
        employment_type="employee",
        position="Waiter",
        email=f"{uuid4()}@example.com",
    )
    db_session.add(employee)
    db_session.flush()

    with client:
        # 1. Create a quote.
        quote_response = client.post(
            "/api/v1/quotes/",
            json=create_quote_payload(customer.id),
        )

        assert quote_response.status_code == 201, quote_response.text

        quote = quote_response.json()
        quote_id = quote["id"]

        assert quote["status"] == "draft"
        assert Decimal(quote["subtotal"]) == Decimal("300.00")
        assert Decimal(quote["total_amount"]) == Decimal("290.00")

        # 2. Send the quote.
        send_response = client.post(
            f"/api/v1/quotes/{quote_id}/send",
        )

        assert send_response.status_code == 200, send_response.text
        assert send_response.json()["status"] == "sent"

        # 3. Accept the quote and create the event.
        accept_response = client.post(
            f"/api/v1/quotes/{quote_id}/accept",
            json=accepted_event_payload(),
        )

        assert accept_response.status_code == 201, accept_response.text

        event = accept_response.json()
        event_id = event["id"]

        assert event["status"] == "draft"
        assert event["client_id"] == str(customer.id)
        assert event["address_line"] == "Calle de Ejemplo, 123"

        # 4. Verify quote conversion and prevent duplicate acceptance.
        updated_quote_response = client.get(
            f"/api/v1/quotes/{quote_id}",
        )

        assert updated_quote_response.status_code == 200

        updated_quote = updated_quote_response.json()

        assert updated_quote["status"] == "accepted"
        assert updated_quote["event_id"] == event_id

        duplicate_acceptance = client.post(
            f"/api/v1/quotes/{quote_id}/accept",
            json=accepted_event_payload(),
        )

        assert duplicate_acceptance.status_code == 422

        # 5. Assign an employee to the event.
        assignment_response = client.post(
            "/api/v1/event-staff-assignments/",
            json={
                "event_id": event_id,
                "employee_id": str(employee.id),
                "position": "Waiter",
                "planned_hours": "5.00",
                "compensation_type": "hourly",
                "compensation_rate": "12.50",
            },
        )

        assert assignment_response.status_code == 201, assignment_response.text

        assignment = assignment_response.json()
        assignment_id = assignment["id"]

        assert Decimal(assignment["planned_compensation"]) == Decimal("62.50")

        # 6. Confirm and complete the assignment with actual hours.
        confirm_response = client.patch(
            f"/api/v1/event-staff-assignments/{assignment_id}",
            json={"status": "confirmed"},
        )

        assert confirm_response.status_code == 200, confirm_response.text

        complete_response = client.patch(
            f"/api/v1/event-staff-assignments/{assignment_id}",
            json={
                "status": "completed",
                "actual_hours": "6.00",
            },
        )

        assert complete_response.status_code == 200, complete_response.text

        assert Decimal(complete_response.json()["actual_compensation"]) == Decimal("75.00")

        # 7. Register an operational expense for the event.
        expense_response = client.post(
            "/api/v1/expenses/",
            json={
                "event_id": event_id,
                "category": "food",
                "description": "Food supplies for the event",
                "amount": "300.00",
                "incurred_at": "2027-01-15",
                "supplier_name": "Local Supplier",
            },
        )

        assert expense_response.status_code == 201, expense_response.text

        expense = expense_response.json()
        expense_id = expense["id"]

        assert Decimal(expense["amount"]) == Decimal("300.00")

        # 8. Register a partial payment for the expense.
        expense_payment_response = client.post(
            "/api/v1/expense-payments/",
            json={
                "expense_id": expense_id,
                "amount": "100.00",
                "paid_at": "2027-01-15T10:00:00Z",
                "method": "bank_transfer",
                "external_reference": "MVP-WORKFLOW-001",
                "notes": "Partial expense payment",
            },
        )

        assert expense_payment_response.status_code == 201, expense_payment_response.text

        # 9. Verify the expense balance.
        expense_balance_response = client.get(
            f"/api/v1/expenses/{expense_id}/balance",
        )

        assert expense_balance_response.status_code == 200

        expense_balance = expense_balance_response.json()

        assert Decimal(expense_balance["expense_amount"]) == Decimal("300.00")
        assert Decimal(expense_balance["total_paid"]) == Decimal("100.00")
        assert Decimal(expense_balance["outstanding"]) == Decimal("200.00")
        assert expense_balance["status"] == "partially_paid"

        # 10. Validate the consolidated event financial summary.
        summary_response = client.get(
            f"/api/v1/events/{event_id}/financial-summary",
        )

        assert summary_response.status_code == 200, summary_response.text

        summary = summary_response.json()

        assert summary["event_id"] == event_id

        assert Decimal(summary["contracted_revenue"]) == Decimal("290.00")
        assert Decimal(summary["final_revenue"]) == Decimal("290.00")

        assert Decimal(summary["realized_labor_cost"]) == Decimal("75.00")
        assert Decimal(summary["operational_expenses"]) == Decimal("300.00")

        assert Decimal(summary["total_realized_cost"]) == Decimal("375.00")
        assert Decimal(summary["realized_operating_result"]) == Decimal("-85.00")

        # The partial payment must not be counted as another expense.
        assert Decimal(summary["operational_expenses"]) != Decimal("400.00")


def test_event_financial_summary_does_not_expose_another_tenant(
    db_session,
    api_client_factory,
    tenant_factory,
):
    """
    A tenant must not be able to retrieve another tenant's
    event financial summary.
    """
    client, _, _ = api_client_factory(
        permission_codes=[PermissionCode.FINANCE_READ],
    )

    other_tenant = tenant_factory(name="Other Workflow Tenant")

    other_customer = Client(
        tenant_id=other_tenant.id,
        name="Other Tenant Customer",
        email=f"{uuid4()}@example.com",
    )
    db_session.add(other_customer)
    db_session.flush()

    other_event = Event(
        tenant_id=other_tenant.id,
        client_id=other_customer.id,
        name="Other Tenant Event",
        starts_at=datetime(2027, 1, 15, 10, tzinfo=UTC),
        ends_at=datetime(2027, 1, 15, 18, tzinfo=UTC),
        guest_count=50,
        status="draft",
        country="ES",
    )
    db_session.add(other_event)
    db_session.flush()

    try:
        with client:
            response = client.get(
                f"/api/v1/events/{other_event.id}/financial-summary",
            )

        assert response.status_code == 404

    finally:
        from app.main import app

        app.dependency_overrides.clear()
