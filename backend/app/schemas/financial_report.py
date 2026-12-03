from datetime import date
from decimal import Decimal

from pydantic import BaseModel


class FinancialReportSummaryRead(BaseModel):
    contracted_revenue: Decimal
    additional_revenue: Decimal
    discount_amount: Decimal
    adjusted_revenue: Decimal

    received_gross: Decimal
    refunded_amount: Decimal
    received_net: Decimal

    expenses_total: Decimal
    expenses_paid: Decimal

    staff_cost_total: Decimal
    staff_cost_estimated: Decimal
    staff_paid: Decimal

    realized_result: Decimal
    projected_result: Decimal


class FinancialReportExpenseCategoryRead(BaseModel):
    category: str
    amount: Decimal
    count: int


class FinancialReportMonthlyRead(BaseModel):
    month: date

    contracted_revenue: Decimal
    additional_revenue: Decimal
    discount_amount: Decimal
    adjusted_revenue: Decimal

    received_net: Decimal

    expenses_total: Decimal
    expenses_paid: Decimal

    staff_cost_total: Decimal
    staff_cost_estimated: Decimal
    staff_paid: Decimal

    realized_result: Decimal
    projected_result: Decimal


class FinancialReportRead(BaseModel):
    start_date: date
    end_date: date
    summary: FinancialReportSummaryRead
    expenses_by_category: list[FinancialReportExpenseCategoryRead]
    monthly_comparison: list[FinancialReportMonthlyRead]
