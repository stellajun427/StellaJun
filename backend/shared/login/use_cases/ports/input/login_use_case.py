from abc import ABC, abstractmethod

from ...dtos.login_dto import LoginDto


class LoginUseCase(ABC):
    """login 입력 포트."""

    @abstractmethod
    def get_login(self) -> LoginDto:
        """상태 확인용 응답."""
