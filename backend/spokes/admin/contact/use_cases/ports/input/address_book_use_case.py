from abc import ABC, abstractmethod

from ...dtos.contact_dto import AddressBook, AddressEntry, AddressEntryDto


class AddressBookUseCase(ABC):
    """관리자 주소록 입력 포트."""

    @abstractmethod
    def list_entries(self, access_token: str) -> AddressBook:
        """주소록 전체."""

    @abstractmethod
    def add_entry(self, access_token: str, entry: AddressEntryDto) -> AddressEntry:
        """한 명 추가. 이미 있는 이메일이면 ContactException."""

    @abstractmethod
    def delete_entry(self, access_token: str, entry_id: int) -> None:
        """한 명 삭제. 없으면 LookupError."""
