from fastapi import APIRouter

from ..service.cctv_service import CctvService

router = APIRouter(prefix="/cctv", tags=["cctv"])


@router.get("")
def get_cctv() -> dict[str, str]:
    CctvService()
    return {"message": "cctv"}
