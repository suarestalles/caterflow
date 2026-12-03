from fastapi import APIRouter

from app.api.v1.endpoints import (
    auth,
    clients,
    employee_compensation_payments,
    employees,
    event_staff_assignments,
    events,
    expense_payments,
    expenses,
    financial_audit_logs,
    financial_overview,
    financial_receivables,
    health,
    menus,
    payments,
    platform_memberships,
    platform_tenants,
    platform_users,
    product_categories,
    products,
    quotes,
    roles,
    users,
)

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth")
api_router.include_router(clients.router, prefix="/clients")
api_router.include_router(employees.router, prefix="/employees")
api_router.include_router(
    employee_compensation_payments.router, prefix="/employee-compensation-payments"
)
api_router.include_router(events.router, prefix="/events")
api_router.include_router(event_staff_assignments.router, prefix="/event-staff-assignments")
api_router.include_router(expenses.router, prefix="/expenses")
api_router.include_router(expense_payments.router, prefix="/expense-payments")
api_router.include_router(financial_audit_logs.router, prefix="/financial-audit-logs")
api_router.include_router(financial_overview.router, prefix="/finance")
api_router.include_router(financial_receivables.router, prefix="/finance")
api_router.include_router(health.router, prefix="/health")
api_router.include_router(menus.router, prefix="/menus")
api_router.include_router(quotes.router, prefix="/quotes")
api_router.include_router(payments.router, prefix="/payments")
api_router.include_router(platform_memberships.router, prefix="/platform-memberships")
api_router.include_router(platform_tenants.router, prefix="/platform-tenants")
api_router.include_router(platform_users.router, prefix="/platform-users")
api_router.include_router(products.router, prefix="/products")
api_router.include_router(product_categories.router, prefix="/product-categories")
api_router.include_router(roles.router, prefix="/roles")
api_router.include_router(users.router, prefix="/users")
