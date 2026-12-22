from abc import ABC, abstractmethod

from ...dtos.auth_dto import AuthDto


class AuthUseCase(ABC):
    """auth 입력 포트."""

    @abstractmethod
    def get_auth(self) -> AuthDto:
        """상태 확인용 응답."""
