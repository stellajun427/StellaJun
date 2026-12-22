from fastapi import APIRouter

from ......use_cases.dtos.auth_dto import AuthDto
from ......use_cases.interactors.auth_interactor import AuthInteractor
from ......use_cases.ports.input.auth_use_case import AuthUseCase

router = APIRouter(prefix="/auth", tags=["auth"])
auth_use_case: AuthUseCase = AuthInteractor()


@router.get("")
def get_auth() -> AuthDto:
    return auth_use_case.get_auth()
