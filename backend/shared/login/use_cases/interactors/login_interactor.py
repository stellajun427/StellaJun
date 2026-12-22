from ..dtos.login_dto import LoginDto
from ..ports.input.login_use_case import LoginUseCase


class LoginInteractor(LoginUseCase):
    def get_login(self) -> LoginDto:
        return LoginDto(message="123")
