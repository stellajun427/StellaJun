import hashlib
import secrets
from datetime import datetime, timedelta, timezone

import bcrypt

from ...domain.constants.contact_constants import ContactConstants
from ...domain.exceptions.contact_exception import ContactConfigError
from ..dtos.contact_dto import AddressEntry, InviteInfo, InviteResult, OutgoingMailDto, StoredInvite
from ..ports.input.invite_use_case import InviteUseCase
from ..ports.output.contact_gateway_port import ContactGatewayPort
from ..ports.output.contact_repository_port import ContactRepositoryPort

INVALID_INVITE = "초대 링크가 만료되었거나 올바르지 않습니다. 관리자에게 초대 메일을 다시 요청해 주세요."


def hash_token(token: str) -> str:
    """초대 토큰은 원문을 메일로만 보내고, DB에는 sha256만 둔다."""
    return hashlib.sha256(token.encode()).hexdigest()


class InviteInteractor(InviteUseCase):
    def __init__(self, contact_repository: ContactRepositoryPort, contact_gateway: ContactGatewayPort):
        self.contact_repository = contact_repository
        self.contact_gateway = contact_gateway

    def send_invites(self, entry_ids: list[int], origin: str | None) -> InviteResult:
        settings = self.contact_gateway.settings()
        if not settings.api_key:
            raise ContactConfigError("RESEND_API_KEY가 설정되지 않았습니다.")
        if not settings.mail_from:
            raise ContactConfigError("MAIL_FROM이 설정되지 않았습니다.")

        wanted = set(entry_ids)
        entries = self.contact_repository.find_entries(sorted(wanted))
        if len(entries) != len(wanted):
            raise LookupError("고른 회원 중 주소록에 없는 사람이 있습니다. 주소록을 새로 불러와 주세요.")

        base_url = origin if origin in ContactConstants.FRONTEND_ORIGINS else ContactConstants.DEFAULT_ORIGIN
        expires_at = (datetime.now(timezone.utc) + timedelta(days=ContactConstants.INVITE_DAYS)).isoformat()
        mails = []
        for entry in entries:
            token = secrets.token_urlsafe(32)
            self.contact_repository.save_invite(entry.id, hash_token(token), expires_at)
            mails.append(OutgoingMailDto(
                sender=settings.mail_from,
                to=[entry.email],
                subject=ContactConstants.INVITE_SUBJECT,
                text=self._invite_text(entry, f"{base_url}{ContactConstants.INVITE_PATH}?token={token}"),
            ))
        self.contact_gateway.send_batch(mails)
        return InviteResult(sent=[entry.email for entry in entries])

    @staticmethod
    def _invite_text(entry: AddressEntry, link: str) -> str:
        return (
            f"{entry.name or entry.email}님, 안녕하세요.\n\n"
            "StellaJun에서 사용할 비밀번호를 등록해 주세요.\n"
            f"아래 링크에서 비밀번호를 정하면 이 이메일({entry.email})과 그 비밀번호로 로그인할 수 있습니다.\n\n"
            f"{link}\n\n"
            f"링크는 {ContactConstants.INVITE_DAYS}일 동안 한 번만 쓸 수 있습니다.\n"
            "잘못 받은 메일이라면 무시해 주세요.\n"
        )

    def _valid_invite(self, token: str) -> StoredInvite:
        invite = self.contact_repository.find_invite(hash_token(token)) if token else None
        if invite is None or datetime.fromisoformat(invite.expires_at) <= datetime.now(timezone.utc):
            raise LookupError(INVALID_INVITE)
        return invite

    def get_invite(self, token: str) -> InviteInfo:
        entry = self._valid_invite(token).entry
        return InviteInfo(name=entry.name, email=entry.email)

    def accept_invite(self, token: str, password: str) -> InviteInfo:
        entry = self._valid_invite(token).entry
        password_hash = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
        self.contact_repository.set_password(entry.id, password_hash)
        return InviteInfo(name=entry.name, email=entry.email)

    def verify_password(self, email: str, password: str) -> AddressEntry | None:
        password_bytes = password.encode()
        if not email or not password or len(password_bytes) > ContactConstants.PASSWORD_MAX_BYTES:
            return None
        found = self.contact_repository.find_password_hash(email.strip())
        if found is None:
            return None
        entry, password_hash = found
        return entry if bcrypt.checkpw(password_bytes, password_hash.encode()) else None
