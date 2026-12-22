from ..dtos.auth_dto import AuthDto
from ..ports.input.auth_use_case import AuthUseCase


class AuthInteractor(AuthUseCase):
    def get_auth(self) -> AuthDto:
        return AuthDto(message="auth")
