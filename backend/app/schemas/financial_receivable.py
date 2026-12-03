
from datetime import date
from decimal import Decimal
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel


class ReceivableStatus(StrEnum):
    PENDING = "pending"
    PARTIALLY_PAID = "partially_paid"
    PAID = "paid"
    OVERDUE = "overdue"


class FinancialReceivableRead(BaseModel):
    installment_id: UUID
    payment_schedule_id: UUID
    event_id: UUID
    event_name: str
    quote_id: UUID
    quote_number: str
    client_name: str
    installment_number: int
    due_date: date
    currency: str
    amount: Decimal
    received_amount: Decimal
    refunded_amount: Decimal
    discount_amount: Decimal
    outstanding: Decimal
    status: ReceivableStatus


class FinancialReceivableListRead(BaseModel):
    items: list[FinancialReceivableRead]
    total: int
    offset: int
    limit: int
