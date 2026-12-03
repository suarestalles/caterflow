
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query

from app.api.v1.deps import (
    get_current_tenant_db,
    require_permission,
)
from app.core.permissions import PermissionCode
from app.db.tenant_session import TenantSession
from app.schemas.financial_overview import FinancialOverviewRead
from app.schemas.financial_report import FinancialReportRead
from app.services import financial_overview
from app.services import financial_reports


router = APIRouter(tags=["Financial Overview"])


@router.get(
    "/overview",
    response_model=FinancialOverviewRead,
    dependencies=[
        Depends(require_permission(PermissionCode.FINANCE_READ)),
    ],
)
def get_overview(
    db: TenantSession = Depends(get_current_tenant_db),
):
    return financial_overview.get_financial_overview(db)


@router.get(
    "/reports",
    response_model=FinancialReportRead,
    dependencies=[
        Depends(require_permission(PermissionCode.FINANCE_READ)),
    ],
)
def get_financial_reports(
    start_date: date = Query(...),
    end_date: date = Query(...),
    db: TenantSession = Depends(get_current_tenant_db),
):
    if start_date > end_date:
        raise HTTPException(
            status_code=422,
            detail="start_date must be before or equal to end_date",
        )

    return financial_reports.get_financial_report(
        db,
        start_date=start_date,
        end_date=end_date,
    )