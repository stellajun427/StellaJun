from abc import ABC, abstractmethod

from ...dtos.contact_dto import MailDetail, MailSettingsDto, MailSummary, OutgoingMailDto


class ContactGatewayPort(ABC):
    """메일 서버 출력 포트."""

    @abstractmethod
    def settings(self) -> MailSettingsDto:
        """현재 메일 설정."""

    @abstractmethod
    def send(self, mail: OutgoingMailDto) -> str:
        """메일을 보내고 메일 id를 돌려준다."""

    @abstractmethod
    def send_batch(self, mails: list[OutgoingMailDto]) -> list[str]:
        """메일 여러 통(100통 이하)을 한 번에 보내고 메일 id들을 돌려준다. 첨부는 보내지 않는다."""

    @abstractmethod
    def list_emails(self, max_emails: int) -> list[MailSummary]:
        """보낸 메일을 최신순으로 max_emails개 안팎까지 모은다."""

    @abstractmethod
    def get_email(self, email_id: str) -> MailDetail:
        """메일 한 통의 상세."""
