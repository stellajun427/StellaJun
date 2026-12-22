from abc import ABC, abstractmethod

from ...dtos.contact_dto import ComposedMailDto, MailDetail, MailPage


class MailAdminUseCase(ABC):
    """관리자 메일함(보낸 메일 목록·상세·메일 쓰기) 입력 포트."""

    @abstractmethod
    def list_emails(self, page: int) -> MailPage:
        """보낸 메일을 최신순으로 한 페이지씩 돌려준다."""

    @abstractmethod
    def get_email(self, email_id: str) -> MailDetail:
        """메일 한 통의 상세."""

    @abstractmethod
    def send(self, mail: ComposedMailDto) -> str:
        """메일을 보내고 메일 id를 돌려준다."""
