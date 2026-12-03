from decimal import Decimal

from sqlalchemy import case, func, select

from app.db.tenant_session import TenantSession
from app.models.employee_compensation_payment import (
    EmployeeCompensationPayment,
)
from app.models.event_financial_adjustment import (
    EventFinancialAdjustment,
    FinancialAdjustmentType,
)
from app.models.event_financial_adjustment_allocation import (
    EventFinancialAdjustmentAllocation,
)
from app.models.event_staff_assignment import (
    EventStaffAssignment,
    EventStaffAssignmentStatus,
)
from app.models.expense import Expense
from app.models.expense_payment import ExpensePayment
from app.models.payment import Payment
from app.models.payment_installment import (
    InstallmentStatus,
    PaymentInstallment,
)
from app.models.payment_refund import (
    PaymentRefund,
    PaymentRefundStatus,
)
from app.models.payment_schedule import (
    PaymentSchedule,
    PaymentScheduleStatus,
)
from app.models.quote import Quote, QuoteStatus
from app.schemas.financial_overview import FinancialOverviewRead

ZERO = Decimal("0.00")


def get_financial_overview(
    db: TenantSession,
) -> FinancialOverviewRead:
    accepted_event_ids = select(Quote.event_id).where(
        Quote.status == QuoteStatus.ACCEPTED.value,
        Quote.event_id.is_not(None),
    )

    contracted_revenue = (
        db.scalar(
            select(
                func.coalesce(
                    func.sum(Quote.total_amount),
                    ZERO,
                )
            ).where(
                Quote.status == QuoteStatus.ACCEPTED.value,
                Quote.event_id.is_not(None),
            )
        )
        or ZERO
    )

    additional_revenue = (
        db.scalar(
            select(
                func.coalesce(
                    func.sum(EventFinancialAdjustment.amount),
                    ZERO,
                )
            ).where(
                EventFinancialAdjustment.event_id.in_(accepted_event_ids),
                EventFinancialAdjustment.adjustment_type
                == FinancialAdjustmentType.ADDITIONAL.value,
            )
        )
        or ZERO
    )

    discount_amount = (
        db.scalar(
            select(
                func.coalesce(
                    func.sum(EventFinancialAdjustment.amount),
                    ZERO,
                )
            ).where(
                EventFinancialAdjustment.event_id.in_(accepted_event_ids),
                EventFinancialAdjustment.adjustment_type == FinancialAdjustmentType.DISCOUNT.value,
            )
        )
        or ZERO
    )

    adjusted_revenue = contracted_revenue + additional_revenue - discount_amount

    received_gross = (
        db.scalar(
            select(
                func.coalesce(
                    func.sum(Payment.amount),
                    ZERO,
                )
            )
        )
        or ZERO
    )

    refunded_amount = (
        db.scalar(
            select(
                func.coalesce(
                    func.sum(PaymentRefund.amount),
                    ZERO,
                )
            ).where(
                PaymentRefund.status == PaymentRefundStatus.COMPLETED,
            )
        )
        or ZERO
    )

    received_net = received_gross - refunded_amount

    payment_total = (
        select(
            func.coalesce(
                func.sum(Payment.amount),
                ZERO,
            )
        )
        .where(
            Payment.installment_id == PaymentInstallment.id,
        )
        .correlate(PaymentInstallment)
        .scalar_subquery()
    )

    refund_total = (
        select(
            func.coalesce(
                func.sum(PaymentRefund.amount),
                ZERO,
            )
        )
        .join(
            Payment,
            Payment.id == PaymentRefund.payment_id,
        )
        .where(
            Payment.installment_id == PaymentInstallment.id,
            PaymentRefund.status == PaymentRefundStatus.COMPLETED,
        )
        .correlate(PaymentInstallment)
        .scalar_subquery()
    )

    discount_allocations = (
        select(
            func.coalesce(
                func.sum(EventFinancialAdjustmentAllocation.allocated_amount),
                ZERO,
            )
        )
        .where(
            EventFinancialAdjustmentAllocation.installment_id == PaymentInstallment.id,
        )
        .correlate(PaymentInstallment)
        .scalar_subquery()
    )

    installment_outstanding = (
        PaymentInstallment.amount - payment_total + refund_total - discount_allocations
    )

    installment_outstanding = case(
        (installment_outstanding > ZERO, installment_outstanding),
        else_=ZERO,
    )

    scheduled_receivables = (
        db.scalar(
            select(
                func.coalesce(
                    func.sum(installment_outstanding),
                    ZERO,
                )
            )
            .join(
                PaymentSchedule,
                PaymentSchedule.id == PaymentInstallment.payment_schedule_id,
            )
            .where(
                PaymentSchedule.status == PaymentScheduleStatus.ACTIVE,
                PaymentInstallment.status != InstallmentStatus.CANCELLED,
            )
        )
        or ZERO
    )

    # Accepted quotes without a payment schedule remain fully outstanding.
    unscheduled_receivables = (
        db.scalar(
            select(
                func.coalesce(
                    func.sum(Quote.total_amount),
                    ZERO,
                )
            ).where(
                Quote.status == QuoteStatus.ACCEPTED.value,
                Quote.event_id.is_not(None),
                ~Quote.id.in_(select(PaymentSchedule.quote_id)),
            )
        )
        or ZERO
    )

    outstanding_receivables = scheduled_receivables + unscheduled_receivables

    expenses_total = (
        db.scalar(
            select(
                func.coalesce(
                    func.sum(Expense.amount),
                    ZERO,
                )
            )
        )
        or ZERO
    )

    expenses_paid = (
        db.scalar(
            select(
                func.coalesce(
                    func.sum(ExpensePayment.amount),
                    ZERO,
                )
            )
        )
        or ZERO
    )

    expenses_outstanding = expenses_total - expenses_paid

    staff_cost_total = (
        db.scalar(
            select(
                func.coalesce(
                    func.sum(EventStaffAssignment.actual_compensation),
                    ZERO,
                )
            ).where(
                EventStaffAssignment.status == EventStaffAssignmentStatus.COMPLETED.value,
                EventStaffAssignment.actual_compensation.is_not(None),
            )
        )
        or ZERO
    )

    staff_cost_estimated = (
        db.scalar(
            select(
                func.coalesce(
                    func.sum(EventStaffAssignment.planned_compensation),
                    ZERO,
                )
            ).where(
                EventStaffAssignment.status.in_(["assigned", "confirmed"]),
            )
        )
        or ZERO
    )

    staff_paid = (
        db.scalar(
            select(
                func.coalesce(
                    func.sum(EmployeeCompensationPayment.amount),
                    ZERO,
                )
            )
        )
        or ZERO
    )

    staff_outstanding = staff_cost_total - staff_paid

    realized_result = received_net - expenses_paid - staff_paid

    projected_result = adjusted_revenue - expenses_total - staff_cost_total - staff_cost_estimated

    return FinancialOverviewRead(
        contracted_revenue=contracted_revenue,
        additional_revenue=additional_revenue,
        discount_amount=discount_amount,
        adjusted_revenue=adjusted_revenue,
        received_gross=received_gross,
        refunded_amount=refunded_amount,
        received_net=received_net,
        outstanding_receivables=outstanding_receivables,
        expenses_total=expenses_total,
        expenses_paid=expenses_paid,
        expenses_outstanding=expenses_outstanding,
        staff_cost_total=staff_cost_total,
        staff_cost_estimated=staff_cost_estimated,
        staff_paid=staff_paid,
        staff_outstanding=staff_outstanding,
        realized_result=realized_result,
        projected_result=projected_result,
    )
