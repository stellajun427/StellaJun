import os

from supabase import Client, create_client

from ....domain.exceptions.contact_exception import AdminConfigError
from ....use_cases.dtos.contact_dto import AddressEntry, AddressEntryDto
from ....use_cases.ports.output.contact_repository_port import ContactRepositoryPort

TABLE = "users"
COLUMNS = "id, name, email, team, role"


class SupabaseContactRepository(ContactRepositoryPort):
    """public.users를 관리자 로그인 토큰으로 읽고 쓴다. 공개 키만 쓰고, 권한은 Supabase RLS 정책이 막는다."""

    def _client(self, access_token: str) -> Client:
        url = os.getenv("SUPABASE_URL", "").strip()
        key = (os.getenv("SUPABASE_KEY") or os.getenv("SUPABASE_ANON_KEY") or "").strip()
        if not url or not key:
            raise AdminConfigError("Supabase 환경변수(SUPABASE_URL, SUPABASE_KEY)가 설정되지 않았습니다.")
        client = create_client(url, key)
        client.postgrest.auth(access_token)
        return client

    def list_entries(self, access_token: str) -> list[AddressEntry]:
        rows = self._client(access_token).table(TABLE).select(COLUMNS).order("id").execute().data
        return [AddressEntry(**row) for row in rows if row.get("email")]

    def add_entry(self, access_token: str, entry: AddressEntryDto) -> AddressEntry:
        rows = self._client(access_token).table(TABLE).insert(entry.model_dump()).execute().data
        if not rows:
            raise PermissionError("주소록에 추가할 권한이 없습니다.")
        return AddressEntry(**{key: rows[0].get(key) for key in ("id", "name", "email", "team", "role")})

    def delete_entry(self, access_token: str, entry_id: int) -> bool:
        rows = self._client(access_token).table(TABLE).delete().eq("id", entry_id).execute().data
        return bool(rows)
