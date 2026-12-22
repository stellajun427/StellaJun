from abc import ABC, abstractmethod


class AdminGatewayPort(ABC):
    """관리자 목록과 로그인 사용자 확인 출력 포트."""

    @abstractmethod
    def admin_emails(self) -> set[str]:
        """관리자 이메일(소문자). 설정이 없으면 빈 집합."""

    @abstractmethod
    def get_user_email(self, access_token: str) -> str | None:
        """토큰 주인의 이메일. 확인할 수 없으면 None, 설정이 없으면 AdminConfigError."""
