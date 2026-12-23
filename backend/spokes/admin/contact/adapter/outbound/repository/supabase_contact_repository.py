import os

from supabase import Client, create_client

from ....domain.exceptions.contact_exception import AdminConfigError
from ....use_cases.dtos.contact_dto import AddressEntry, AddressEntryDto, StoredInvite
from ....use_cases.ports.output.contact_repository_port import ContactRepositoryPort

TABLE = "users"
COLUMNS = "id, name, email, team, role, password_hash"
ENTRY_FIELDS = ("id", "name", "email", "team", "role")


def to_entry(row: dict) -> AddressEntry:
    """password_hash는 백엔드 밖으로 내보내지 않고 등록 여부만 남긴다."""
    return AddressEntry(**{key: row.get(key) for key in ENTRY_FIELDS}, has_password=bool(row.get("password_hash")))


class SupabaseContactRepository(ContactRepositoryPort):
    """public.users를 service role 키로 읽고 쓴다. 테이블은 anon·authenticated에 막혀 있고 백엔드만 접근한다.

    관리자 확인은 라우터(require_admin)가 먼저 하므로 access_token은 받기만 한다.
    """

    def _client(self) -> Client:
        url = os.getenv("SUPABASE_URL", "").strip()
        key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
        if not url or not key:
            raise AdminConfigError("Supabase 환경변수(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)가 설정되지 않았습니다.")
        return create_client(url, key)

    def list_entries(self, access_token: str) -> list[AddressEntry]:
        rows = self._client().table(TABLE).select(COLUMNS).order("id").execute().data
        return [to_entry(row) for row in rows if row.get("email")]

    def add_entry(self, access_token: str, entry: AddressEntryDto) -> AddressEntry:
        rows = self._client().table(TABLE).insert(entry.model_dump()).execute().data
        if not rows:
            raise PermissionError("주소록에 추가할 권한이 없습니다.")
        return to_entry(rows[0])

    def delete_entry(self, access_token: str, entry_id: int) -> bool:
        rows = self._client().table(TABLE).delete().eq("id", entry_id).execute().data
        return bool(rows)

    def find_entries(self, entry_ids: list[int]) -> list[AddressEntry]:
        rows = self._client().table(TABLE).select(COLUMNS).in_("id", entry_ids).order("id").execute().data
        return [to_entry(row) for row in rows if row.get("email")]

    def save_invite(self, entry_id: int, token_hash: str, expires_at: str) -> None:
        self._client().table(TABLE).update(
            {"invite_token_hash": token_hash, "invite_expires_at": expires_at}
        ).eq("id", entry_id).execute()

    def find_invite(self, token_hash: str) -> StoredInvite | None:
        rows = (
            self._client().table(TABLE).select(f"{COLUMNS}, invite_expires_at")
            .eq("invite_token_hash", token_hash).limit(1).execute().data
        )
        if not rows or not rows[0].get("email") or not rows[0].get("invite_expires_at"):
            return None
        return StoredInvite(entry=to_entry(rows[0]), expires_at=rows[0]["invite_expires_at"])

    def set_password(self, entry_id: int, password_hash: str) -> None:
        self._client().table(TABLE).update(
            {"password_hash": password_hash, "invite_token_hash": None, "invite_expires_at": None}
        ).eq("id", entry_id).execute()

    def find_password_hash(self, email: str) -> tuple[AddressEntry, str] | None:
        # ilike로 대소문자를 무시한다. 이메일의 _ % \ 는 와일드카드가 아니도록 이스케이프한다.
        pattern = email.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        rows = self._client().table(TABLE).select(COLUMNS).ilike("email", pattern).limit(2).execute().data
        if len(rows) != 1 or not rows[0].get("password_hash"):
            return None
        return to_entry(rows[0]), rows[0]["password_hash"]
