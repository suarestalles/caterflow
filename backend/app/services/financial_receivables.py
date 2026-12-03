
from datetime import date, datetime
from zoneinfo import ZoneInfo
from decimal import Decimal

from sqlalchemy import case, func, literal, select

from app.db.tenant_session import TenantSession
from app.models.client import Client
from app.models.event import Event
from app.models.event_financial_adjustment_allocation import (
    EventFinancialAdjustmentAllocation,
)
from app.models.payment import Payment
from app.models.payment_installment import PaymentInstallment
from app.models.payment_refund import (
    PaymentRefund,
    PaymentRefundStatus,
)
from app.models.payment_schedule import (
    PaymentSchedule,
    PaymentScheduleStatus,
)
from app.models.quote import Quote


ZERO = Decimal("0.00")


def list_receivables(
    db: TenantSession,
    *,
    offset: int = 0,
    limit: int = 20,
    status_filter: str = "all",
    due_from: date | None = None,
    due_to: date | None = None,
) -> tuple[list[dict], int]:
    payment_totals = (
        select(
            Payment.installment_id.label("installment_id"),
            func.sum(Payment.amount).label("received_amount"),
        )
        .group_by(Payment.installment_id)
        .subquery()
    )

    refund_totals = (
        select(
            Payment.installment_id.label("installment_id"),
            func.sum(PaymentRefund.amount).label("refunded_amount"),
        )
        .join(
            PaymentRefund,
            PaymentRefund.payment_id == Payment.id,
        )
        .where(
            PaymentRefund.status == PaymentRefundStatus.COMPLETED,
        )
        .group_by(Payment.installment_id)
        .subquery()
    )

    discount_totals = (
        select(
            EventFinancialAdjustmentAllocation.installment_id.label(
                "installment_id"
            ),
            func.sum(
                EventFinancialAdjustmentAllocation.allocated_amount
            ).label("discount_amount"),
        )
        .group_by(EventFinancialAdjustmentAllocation.installment_id)
        .subquery()
    )

    received = func.coalesce(
        payment_totals.c.received_amount,
        literal(ZERO),
    )
    refunded = func.coalesce(
        refund_totals.c.refunded_amount,
        literal(ZERO),
    )
    discount = func.coalesce(
        discount_totals.c.discount_amount,
        literal(ZERO),
    )

    settled = received - refunded + discount
    outstanding = case(
        (settled >= PaymentInstallment.amount, literal(ZERO)),
        else_=PaymentInstallment.amount - settled,
    )

    today = datetime.now(ZoneInfo("Europe/Madrid")).date()

    receivable_status = case(
        (outstanding <= ZERO, literal("paid")),
        (PaymentInstallment.due_date < today, literal("overdue")),
        (settled > ZERO, literal("partially_paid")),
        else_=literal("pending"),
    )

    statement = (
        select(
            PaymentInstallment.id.label("installment_id"),
            PaymentSchedule.id.label("payment_schedule_id"),
            Event.id.label("event_id"),
            Event.name.label("event_name"),
            Quote.id.label("quote_id"),
            Quote.quote_number.label("quote_number"),
            Client.name.label("client_name"),
            PaymentInstallment.installment_number.label(
                "installment_number"
            ),
            PaymentInstallment.due_date.label("due_date"),
            PaymentSchedule.currency.label("currency"),
            PaymentInstallment.amount.label("amount"),
            received.label("received_amount"),
            refunded.label("refunded_amount"),
            discount.label("discount_amount"),
            outstanding.label("outstanding"),
            receivable_status.label("status"),
        )
        .join(
            PaymentSchedule,
            PaymentSchedule.id == PaymentInstallment.payment_schedule_id,
        )
        .join(
            Event,
            Event.id == PaymentSchedule.event_id,
        )
        .join(
            Client,
            Client.id == Event.client_id,
        )
        .join(
            Quote,
            Quote.id == PaymentSchedule.quote_id,
        )
        .outerjoin(
            payment_totals,
            payment_totals.c.installment_id == PaymentInstallment.id,
        )
        .outerjoin(
            refund_totals,
            refund_totals.c.installment_id == PaymentInstallment.id,
        )
        .outerjoin(
            discount_totals,
            discount_totals.c.installment_id == PaymentInstallment.id,
        )
        .where(
            PaymentSchedule.status == PaymentScheduleStatus.ACTIVE,
            PaymentInstallment.status != "cancelled",
        )
    )

    if due_from is not None:
        statement = statement.where(
            PaymentInstallment.due_date >= due_from
        )

    if due_to is not None:
        statement = statement.where(
            PaymentInstallment.due_date <= due_to
        )

    if status_filter != "all":
        statement = statement.where(
            receivable_status == status_filter
        )

    count_statement = (
        select(func.count())
        .select_from(statement.order_by(None).subquery())
    )
    total = db.scalar(count_statement) or 0

    statement = (
        statement
        .order_by(
            PaymentInstallment.due_date.asc(),
            Event.starts_at.asc(),
            PaymentInstallment.installment_number.asc(),
        )
        .offset(offset)
        .limit(limit)
    )

    rows = db.execute(statement).mappings().all()

    return [dict(row) for row in rows], total
