from fastapi import APIRouter

from ..service.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])


@router.get("")
def get_auth() -> dict[str, str]:
    AuthService()
    return {"message": "auth"}
