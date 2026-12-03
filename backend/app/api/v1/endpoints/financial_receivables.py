
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.v1.deps import get_current_tenant_db, require_permission
from app.core.permissions import PermissionCode
from app.db.tenant_session import TenantSession
from app.schemas.financial_receivable import FinancialReceivableListRead
from app.services import financial_receivables


router = APIRouter(tags=["Financial Receivables"])


@router.get(
    "/receivables",
    response_model=FinancialReceivableListRead,
    dependencies=[
        Depends(require_permission(PermissionCode.FINANCE_READ)),
    ],
)
def list_receivables(
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    status_filter: str = Query(
        default="all",
        alias="status",
        pattern="^(all|pending|partially_paid|paid|overdue)$",
    ),
    due_from: date | None = Query(default=None),
    due_to: date | None = Query(default=None),
    db: TenantSession = Depends(get_current_tenant_db),
):
    if due_from is not None and due_to is not None and due_from > due_to:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="The start date cannot be later than the end date.",
        )

    items, total = financial_receivables.list_receivables(
        db,
        offset=offset,
        limit=limit,
        status_filter=status_filter,
        due_from=due_from,
        due_to=due_to,
    )

    return {
        "items": items,
        "total": total,
        "offset": offset,
        "limit": limit,
    }
