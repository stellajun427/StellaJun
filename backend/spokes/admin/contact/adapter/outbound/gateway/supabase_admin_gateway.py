import os

from supabase import create_client

from ....domain.exceptions.contact_exception import AdminConfigError
from ....use_cases.ports.output.admin_gateway_port import AdminGatewayPort


class SupabaseAdminGateway(AdminGatewayPort):
    """ADMIN_EMAILS(쉼표 구분)를 읽고, Supabase Auth로 로그인 토큰의 이메일을 확인한다."""

    def admin_emails(self) -> set[str]:
        return {email.strip().lower() for email in os.getenv("ADMIN_EMAILS", "").split(",") if email.strip()}

    def get_user_email(self, access_token: str) -> str | None:
        url = os.getenv("SUPABASE_URL", "").strip()
        key = (os.getenv("SUPABASE_KEY") or os.getenv("SUPABASE_ANON_KEY") or "").strip()
        if not url or not key:
            raise AdminConfigError("Supabase 환경변수(SUPABASE_URL, SUPABASE_KEY)가 설정되지 않았습니다.")
        try:
            user = create_client(url, key).auth.get_user(access_token).user
        except Exception:
            return None
        if not user or not user.email:
            return None
        return user.email
