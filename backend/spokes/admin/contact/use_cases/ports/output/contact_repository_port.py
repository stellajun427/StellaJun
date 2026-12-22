from abc import ABC, abstractmethod

from ...dtos.contact_dto import AddressEntry, AddressEntryDto


class ContactRepositoryPort(ABC):
    """주소록(public.users) 저장소 출력 포트. 관리자 로그인 토큰으로 접근해 RLS가 권한을 판단한다."""

    @abstractmethod
    def list_entries(self, access_token: str) -> list[AddressEntry]:
        """주소록 전체를 id 순으로 돌려준다."""

    @abstractmethod
    def add_entry(self, access_token: str, entry: AddressEntryDto) -> AddressEntry:
        """한 명을 추가하고 저장된 줄을 돌려준다."""

    @abstractmethod
    def delete_entry(self, access_token: str, entry_id: int) -> bool:
        """한 명을 지운다. 지울 줄이 없으면 False."""
