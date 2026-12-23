from abc import ABC, abstractmethod

from ...dtos.contact_dto import AddressEntry, AddressEntryDto, StoredInvite


class ContactRepositoryPort(ABC):
    """주소록(public.users) 저장소 출력 포트. 관리자 확인은 라우터(require_admin)가 먼저 한다."""

    @abstractmethod
    def list_entries(self, access_token: str) -> list[AddressEntry]:
        """주소록 전체를 id 순으로 돌려준다."""

    @abstractmethod
    def add_entry(self, access_token: str, entry: AddressEntryDto) -> AddressEntry:
        """한 명을 추가하고 저장된 줄을 돌려준다."""

    @abstractmethod
    def delete_entry(self, access_token: str, entry_id: int) -> bool:
        """한 명을 지운다. 지울 줄이 없으면 False."""

    @abstractmethod
    def find_entries(self, entry_ids: list[int]) -> list[AddressEntry]:
        """id가 entry_ids에 있는 사람들."""

    @abstractmethod
    def save_invite(self, entry_id: int, token_hash: str, expires_at: str) -> None:
        """초대 토큰 해시와 만료 시각을 저장한다 (이전 초대는 덮어쓴다)."""

    @abstractmethod
    def find_invite(self, token_hash: str) -> StoredInvite | None:
        """토큰 해시로 초대를 찾는다. 없으면 None."""

    @abstractmethod
    def set_password(self, entry_id: int, password_hash: str) -> None:
        """password_hash를 저장하고 초대 토큰을 지운다."""

    @abstractmethod
    def find_password_hash(self, email: str) -> tuple[AddressEntry, str] | None:
        """이메일(대소문자 무시)이 같은 사람과 password_hash. 없거나 등록 전이면 None."""
