from fastapi import APIRouter

from ..service.admin_service import AdminService

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("")
def get_admin() -> dict[str, str]:
    AdminService()
    return {"message": "admin"}
