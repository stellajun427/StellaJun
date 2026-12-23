from abc import ABC, abstractmethod

from ...dtos.contact_dto import AddressEntry, InviteInfo, InviteResult


class InviteUseCase(ABC):
    """주소록 회원에게 비밀번호 등록 초대 링크를 보내고, 등록한 비밀번호(password_hash)로 로그인을 확인하는 입력 포트."""

    @abstractmethod
    def send_invites(self, entry_ids: list[int], origin: str | None) -> InviteResult:
        """고른 회원마다 새 초대 링크를 만들어 메일로 보낸다. 고른 회원이 주소록에 없으면 LookupError."""

    @abstractmethod
    def get_invite(self, token: str) -> InviteInfo:
        """초대 링크 주인. 없거나 만료된 링크면 LookupError."""

    @abstractmethod
    def accept_invite(self, token: str, password: str) -> InviteInfo:
        """비밀번호를 password_hash로 저장하고 링크를 없앤다. 없거나 만료된 링크면 LookupError."""

    @abstractmethod
    def verify_password(self, email: str, password: str) -> AddressEntry | None:
        """이메일과 등록한 비밀번호가 맞으면 그 회원, 아니면 None."""
