
from datetime import date
from decimal import Decimal

from sqlalchemy import func, select

from app.db.tenant_session import TenantSession
from app.models.employee_compensation_payment import (
    EmployeeCompensationPayment,
)
from app.models.event import Event
from app.models.event_financial_adjustment import (
    EventFinancialAdjustment,
    FinancialAdjustmentType,
)
from app.models.event_staff_assignment import (
    EventStaffAssignment,
    EventStaffAssignmentStatus,
)
from app.models.expense import Expense
from app.models.expense_payment import ExpensePayment
from app.models.payment import Payment
from app.models.payment_refund import (
    PaymentRefund,
    PaymentRefundStatus,
)
from app.models.quote import Quote, QuoteStatus
from app.schemas.financial_report import (
    FinancialReportExpenseCategoryRead,
    FinancialReportMonthlyRead,
    FinancialReportRead,
    FinancialReportSummaryRead,
)


ZERO = Decimal("0.00")


def _sum(db: TenantSession, statement) -> Decimal:
    return db.scalar(statement) or ZERO


def _in_period(column, start_date: date, end_date: date):
    return func.date(column).between(start_date, end_date)


def _month_starts(start_date: date, end_date: date) -> list[date]:
    current = start_date.replace(day=1)
    last = end_date.replace(day=1)
    months = []

    while current <= last:
        months.append(current)

        if current.month == 12:
            current = date(current.year + 1, 1, 1)
        else:
            current = date(current.year, current.month + 1, 1)

    return months


def _monthly_sums(
    db: TenantSession,
    *,
    date_column,
    amount_column,
    start_date: date,
    end_date: date,
    extra_filters: tuple = (),
) -> dict[date, Decimal]:
    month_expression = func.date_trunc("month", date_column)

    statement = (
        select(
            month_expression,
            func.coalesce(func.sum(amount_column), ZERO),
        )
        .where(
            _in_period(date_column, start_date, end_date),
            *extra_filters,
        )
        .group_by(month_expression)
    )

    result = {}

    for month_value, amount in db.execute(statement):
        month = month_value.date().replace(day=1)
        result[month] = amount or ZERO

    return result


def _monthly_event_sums(
    db: TenantSession,
    *,
    amount_column,
    start_date: date,
    end_date: date,
    extra_filters: tuple = (),
    join_model=None,
) -> dict[date, Decimal]:
    month_expression = func.date_trunc("month", Event.starts_at)

    statement = select(
        month_expression,
        func.coalesce(func.sum(amount_column), ZERO),
    )

    if join_model is Quote:
        statement = statement.join(
            Event,
            Event.id == Quote.event_id,
        )
    elif join_model is EventFinancialAdjustment:
        statement = statement.join(
            Event,
            Event.id == EventFinancialAdjustment.event_id,
        )
    elif join_model is EventStaffAssignment:
        statement = statement.join(
            Event,
            Event.id == EventStaffAssignment.event_id,
        )

    statement = (
        statement
        .where(
            _in_period(Event.starts_at, start_date, end_date),
            *extra_filters,
        )
        .group_by(month_expression)
    )

    result = {}

    for month_value, amount in db.execute(statement):
        month = month_value.date().replace(day=1)
        result[month] = amount or ZERO

    return result


def get_financial_report(
    db: TenantSession,
    *,
    start_date: date,
    end_date: date,
) -> FinancialReportRead:
    if start_date > end_date:
        raise ValueError("start_date must be before or equal to end_date")

    accepted_quotes = (
        Quote.status == QuoteStatus.ACCEPTED.value,
        Quote.event_id.is_not(None),
    )

    # ---------------------------------------------------------
    # Event-based revenue and costs
    # ---------------------------------------------------------

    contracted_revenue = _sum(
        db,
        select(func.coalesce(func.sum(Quote.total_amount), ZERO))
        .join(Event, Event.id == Quote.event_id)
        .where(
            *accepted_quotes,
            _in_period(Event.starts_at, start_date, end_date),
        ),
    )

    accepted_event_ids = (
        select(Quote.event_id)
        .join(Event, Event.id == Quote.event_id)
        .where(
            *accepted_quotes,
            _in_period(Event.starts_at, start_date, end_date),
        )
    )

    additional_revenue = _sum(
        db,
        select(
            func.coalesce(
                func.sum(EventFinancialAdjustment.amount),
                ZERO,
            )
        ).where(
            EventFinancialAdjustment.event_id.in_(accepted_event_ids),
            EventFinancialAdjustment.adjustment_type
            == FinancialAdjustmentType.ADDITIONAL.value,
        ),
    )

    discount_amount = _sum(
        db,
        select(
            func.coalesce(
                func.sum(EventFinancialAdjustment.amount),
                ZERO,
            )
        ).where(
            EventFinancialAdjustment.event_id.in_(accepted_event_ids),
            EventFinancialAdjustment.adjustment_type
            == FinancialAdjustmentType.DISCOUNT.value,
        ),
    )

    adjusted_revenue = (
        contracted_revenue
        + additional_revenue
        - discount_amount
    )

    expenses_total = _sum(
        db,
        select(func.coalesce(func.sum(Expense.amount), ZERO)).where(
            _in_period(Expense.incurred_at, start_date, end_date),
        ),
    )

    staff_cost_total = _sum(
        db,
        select(
            func.coalesce(
                func.sum(EventStaffAssignment.actual_compensation),
                ZERO,
            )
        )
        .join(Event, Event.id == EventStaffAssignment.event_id)
        .where(
            EventStaffAssignment.status
            == EventStaffAssignmentStatus.COMPLETED.value,
            EventStaffAssignment.actual_compensation.is_not(None),
            _in_period(Event.starts_at, start_date, end_date),
        ),
    )

    staff_cost_estimated = _sum(
        db,
        select(
            func.coalesce(
                func.sum(EventStaffAssignment.planned_compensation),
                ZERO,
            )
        )
        .join(Event, Event.id == EventStaffAssignment.event_id)
        .where(
            EventStaffAssignment.status.in_(["assigned", "confirmed"]),
            _in_period(Event.starts_at, start_date, end_date),
        ),
    )

    # ---------------------------------------------------------
    # Cash movements
    # ---------------------------------------------------------

    received_gross = _sum(
        db,
        select(func.coalesce(func.sum(Payment.amount), ZERO)).where(
            _in_period(Payment.received_at, start_date, end_date),
        ),
    )

    refunded_amount = _sum(
        db,
        select(
            func.coalesce(func.sum(PaymentRefund.amount), ZERO)
        ).where(
            PaymentRefund.status == PaymentRefundStatus.COMPLETED,
            _in_period(PaymentRefund.refunded_at, start_date, end_date),
        ),
    )

    received_net = received_gross - refunded_amount

    expenses_paid = _sum(
        db,
        select(
            func.coalesce(func.sum(ExpensePayment.amount), ZERO)
        ).where(
            _in_period(ExpensePayment.paid_at, start_date, end_date),
        ),
    )

    staff_paid = _sum(
        db,
        select(
            func.coalesce(
                func.sum(EmployeeCompensationPayment.amount),
                ZERO,
            )
        ).where(
            _in_period(
                EmployeeCompensationPayment.paid_at,
                start_date,
                end_date,
            ),
        ),
    )

    realized_result = (
        received_net
        - expenses_paid
        - staff_paid
    )

    projected_result = (
        adjusted_revenue
        - expenses_total
        - staff_cost_total
        - staff_cost_estimated
    )

    summary = FinancialReportSummaryRead(
        contracted_revenue=contracted_revenue,
        additional_revenue=additional_revenue,
        discount_amount=discount_amount,
        adjusted_revenue=adjusted_revenue,
        received_gross=received_gross,
        refunded_amount=refunded_amount,
        received_net=received_net,
        expenses_total=expenses_total,
        expenses_paid=expenses_paid,
        staff_cost_total=staff_cost_total,
        staff_cost_estimated=staff_cost_estimated,
        staff_paid=staff_paid,
        realized_result=realized_result,
        projected_result=projected_result,
    )

    # ---------------------------------------------------------
    # Expenses grouped by category
    # ---------------------------------------------------------

    category_rows = db.execute(
        select(
            Expense.category,
            func.coalesce(func.sum(Expense.amount), ZERO),
            func.count(Expense.id),
        )
        .where(
            _in_period(Expense.incurred_at, start_date, end_date),
        )
        .group_by(Expense.category)
        .order_by(Expense.category)
    ).all()

    expenses_by_category = [
        FinancialReportExpenseCategoryRead(
            category=category,
            amount=amount or ZERO,
            count=count,
        )
        for category, amount, count in category_rows
    ]

    # ---------------------------------------------------------
    # Monthly comparison
    # ---------------------------------------------------------

    monthly = {
        month: {}
        for month in _month_starts(start_date, end_date)
    }

    monthly_sources = {
        "contracted_revenue": _monthly_event_sums(
            db,
            amount_column=Quote.total_amount,
            start_date=start_date,
            end_date=end_date,
            extra_filters=accepted_quotes,
            join_model=Quote,
        ),
        "additional_revenue": _monthly_event_sums(
            db,
            amount_column=EventFinancialAdjustment.amount,
            start_date=start_date,
            end_date=end_date,
            extra_filters=(
                EventFinancialAdjustment.adjustment_type
                == FinancialAdjustmentType.ADDITIONAL.value,
                Event.id.in_(accepted_event_ids),
            ),
            join_model=EventFinancialAdjustment,
        ),
        "discount_amount": _monthly_event_sums(
            db,
            amount_column=EventFinancialAdjustment.amount,
            start_date=start_date,
            end_date=end_date,
            extra_filters=(
                EventFinancialAdjustment.adjustment_type
                == FinancialAdjustmentType.DISCOUNT.value,
                Event.id.in_(accepted_event_ids),
            ),
            join_model=EventFinancialAdjustment,
        ),
        "expenses_total": _monthly_sums(
            db,
            date_column=Expense.incurred_at,
            amount_column=Expense.amount,
            start_date=start_date,
            end_date=end_date,
        ),
        "expenses_paid": _monthly_sums(
            db,
            date_column=ExpensePayment.paid_at,
            amount_column=ExpensePayment.amount,
            start_date=start_date,
            end_date=end_date,
        ),
        "received_gross": _monthly_sums(
            db,
            date_column=Payment.received_at,
            amount_column=Payment.amount,
            start_date=start_date,
            end_date=end_date,
        ),
        "refunded_amount": _monthly_sums(
            db,
            date_column=PaymentRefund.refunded_at,
            amount_column=PaymentRefund.amount,
            start_date=start_date,
            end_date=end_date,
            extra_filters=(
                PaymentRefund.status == PaymentRefundStatus.COMPLETED,
            ),
        ),
        "staff_cost_total": _monthly_event_sums(
            db,
            amount_column=EventStaffAssignment.actual_compensation,
            start_date=start_date,
            end_date=end_date,
            extra_filters=(
                EventStaffAssignment.status
                == EventStaffAssignmentStatus.COMPLETED.value,
                EventStaffAssignment.actual_compensation.is_not(None),
            ),
            join_model=EventStaffAssignment,
        ),
        "staff_cost_estimated": _monthly_event_sums(
            db,
            amount_column=EventStaffAssignment.planned_compensation,
            start_date=start_date,
            end_date=end_date,
            extra_filters=(
                EventStaffAssignment.status.in_(["assigned", "confirmed"]),
            ),
            join_model=EventStaffAssignment,
        ),
        "staff_paid": _monthly_sums(
            db,
            date_column=EmployeeCompensationPayment.paid_at,
            amount_column=EmployeeCompensationPayment.amount,
            start_date=start_date,
            end_date=end_date,
        ),
    }

    for field, values in monthly_sources.items():
        for month, amount in values.items():
            if month in monthly:
                monthly[month][field] = amount

    monthly_comparison = []

    for month, values in monthly.items():
        contracted = values.get("contracted_revenue", ZERO)
        additional = values.get("additional_revenue", ZERO)
        discount = values.get("discount_amount", ZERO)

        adjusted = contracted + additional - discount

        received = (
            values.get("received_gross", ZERO)
            - values.get("refunded_amount", ZERO)
        )

        month_expenses = values.get("expenses_total", ZERO)
        month_expenses_paid = values.get("expenses_paid", ZERO)
        month_staff_cost = values.get("staff_cost_total", ZERO)
        month_staff_estimated = values.get(
            "staff_cost_estimated",
            ZERO,
        )
        month_staff_paid = values.get("staff_paid", ZERO)

        monthly_comparison.append(
            FinancialReportMonthlyRead(
                month=month,
                contracted_revenue=contracted,
                additional_revenue=additional,
                discount_amount=discount,
                adjusted_revenue=adjusted,
                received_net=received,
                expenses_total=month_expenses,
                expenses_paid=month_expenses_paid,
                staff_cost_total=month_staff_cost,
                staff_cost_estimated=month_staff_estimated,
                staff_paid=month_staff_paid,
                realized_result=(
                    received
                    - month_expenses_paid
                    - month_staff_paid
                ),
                projected_result=(
                    adjusted
                    - month_expenses
                    - month_staff_cost
                    - month_staff_estimated
                ),
            )
        )

    return FinancialReportRead(
        start_date=start_date,
        end_date=end_date,
        summary=summary,
        expenses_by_category=expenses_by_category,
        monthly_comparison=monthly_comparison,
    )
