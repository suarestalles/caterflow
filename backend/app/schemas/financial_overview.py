
from decimal import Decimal

from pydantic import BaseModel


class FinancialOverviewRead(BaseModel):
    contracted_revenue: Decimal
    additional_revenue: Decimal
    discount_amount: Decimal
    adjusted_revenue: Decimal

    received_gross: Decimal
    refunded_amount: Decimal
    received_net: Decimal
    outstanding_receivables: Decimal

    expenses_total: Decimal
    expenses_paid: Decimal
    expenses_outstanding: Decimal

    staff_cost_total: Decimal
    staff_cost_estimated: Decimal
    staff_paid: Decimal
    staff_outstanding: Decimal

    realized_result: Decimal
    projected_result: Decimal

    realized_result: Decimal
