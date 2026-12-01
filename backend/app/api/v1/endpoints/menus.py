
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.v1.deps import get_current_tenant_db, require_permission
from app.core.permissions import PermissionCode
from app.db.tenant_session import TenantSession
from app.schemas.menu import (
    MenuCreate,
    MenuItemsReplace,
    MenuListResponse,
    MenuResponse,
    MenuUpdate,
)
from app.services.menus import (
    InvalidMenuDataError,
    MenuAlreadyActiveError,
    MenuAlreadyExistsError,
    MenuNotFoundError,
    archive_menu,
    create_menu,
    get_menu,
    get_menus,
    update_menu,
    update_menu_items,
    restore_menu
)


router = APIRouter(tags=["Menus"])


@router.post(
    "/",
    response_model=MenuResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[
        Depends(require_permission(PermissionCode.MENUS_CREATE))
    ],
)
def create_menu_endpoint(
    data: MenuCreate,
    db: TenantSession = Depends(get_current_tenant_db),
):
    try:
        return create_menu(
            db,
            data=data.model_dump(),
        )
    except MenuAlreadyExistsError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    except InvalidMenuDataError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc


@router.get(
    "/",
    response_model=MenuListResponse,
    dependencies=[
        Depends(require_permission(PermissionCode.MENUS_READ))
    ],
)
def list_menus_endpoint(
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    search: str | None = None,
    menu_status: str = Query(
        default="active",
        alias="status",
        pattern="^(active|inactive|all)$",
    ),
    db: TenantSession = Depends(get_current_tenant_db),
):
    is_active = {
        "active": True,
        "inactive": False,
        "all": None,
    }[menu_status]

    items, total = get_menus(
        db,
        offset=offset,
        limit=limit,
        search=search,
        is_active=is_active,
    )

    return MenuListResponse(
        items=items,
        total=total,
        offset=offset,
        limit=limit,
    )


@router.get(
    "/{menu_id}",
    response_model=MenuResponse,
    dependencies=[
        Depends(require_permission(PermissionCode.MENUS_READ))
    ],
)
def get_menu_endpoint(
    menu_id: UUID,
    db: TenantSession = Depends(get_current_tenant_db),
):
    try:
        return get_menu(db, menu_id=menu_id)
    except MenuNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc


@router.patch(
    "/{menu_id}",
    response_model=MenuResponse,
    dependencies=[
        Depends(require_permission(PermissionCode.MENUS_UPDATE))
    ],
)
def update_menu_endpoint(
    menu_id: UUID,
    data: MenuUpdate,
    db: TenantSession = Depends(get_current_tenant_db),
):
    try:
        return update_menu(
            db,
            menu_id=menu_id,
            data=data.model_dump(exclude_unset=True),
        )
    except MenuNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except MenuAlreadyExistsError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc


@router.put(
    "/{menu_id}/items",
    response_model=MenuResponse,
    dependencies=[
        Depends(require_permission(PermissionCode.MENUS_UPDATE))
    ],
)
def update_menu_items_endpoint(
    menu_id: UUID,
    data: MenuItemsReplace,
    db: TenantSession = Depends(get_current_tenant_db),
):
    try:
        return update_menu_items(
            db,
            menu_id=menu_id,
            items=[
                item.model_dump()
                for item in data.items
            ],
        )
    except MenuNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except InvalidMenuDataError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc


@router.post(
    "/{menu_id}/archive",
    response_model=MenuResponse,
    dependencies=[
        Depends(require_permission(PermissionCode.MENUS_ARCHIVE))
    ],
)
def archive_menu_endpoint(
    menu_id: UUID,
    db: TenantSession = Depends(get_current_tenant_db),
):
    try:
        return archive_menu(db, menu_id=menu_id)
    except MenuNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc


@router.post(
    "/{menu_id}/restore",
    response_model=MenuResponse,
    dependencies=[
        Depends(require_permission(PermissionCode.MENUS_RESTORE))
    ],
)
def restore_menu_endpoint(
    menu_id: UUID,
    db: TenantSession = Depends(get_current_tenant_db),
):
    try:
        return restore_menu(
            db,
            menu_id=menu_id,
        )
    except MenuNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except (
        MenuAlreadyActiveError,
        MenuAlreadyExistsError,
    ) as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc