from fastapi import APIRouter

from ......use_cases.dtos.login_dto import LoginDto
from ......use_cases.interactors.login_interactor import LoginInteractor
from ......use_cases.ports.input.login_use_case import LoginUseCase

router = APIRouter(prefix="/login")
login_use_case: LoginUseCase = LoginInteractor()


@router.get("")
def feature() -> LoginDto:
    return login_use_case.get_login()
