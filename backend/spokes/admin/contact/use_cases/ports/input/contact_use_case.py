from abc import ABC, abstractmethod

from ...dtos.contact_dto import ContactDto


class ContactUseCase(ABC):
    """방문자 문의 메일 입력 포트."""

    @abstractmethod
    def get_recipient(self) -> str:
        """문의를 받는 메일 주소. 설정이 없으면 ContactConfigError."""

    @abstractmethod
    def send(self, message: ContactDto, files: list[tuple[str, bytes]]) -> None:
        """문의를 메일로 보낸다. 첨부 규칙 위반은 ContactException."""
