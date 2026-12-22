from abc import ABC, abstractmethod


class AdminUseCase(ABC):
    """로그인 세션이 관리자(ADMIN_EMAILS)인지 확인하는 입력 포트."""

    @abstractmethod
    def get_admin_email(self, access_token: str | None) -> str | None:
        """관리자 이메일. 세션이 없으면 None, 관리자가 아니면 PermissionError, 설정이 없으면 AdminConfigError."""
