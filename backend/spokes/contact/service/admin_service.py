import os

from supabase import create_client


class AdminConfigError(Exception):
    """Admin settings are missing from backend/.env."""


class AdminService:
    """Check that a login session belongs to an admin listed in ADMIN_EMAILS (comma-separated)."""

    def __init__(self):
        self.admin_emails = {
            email.strip().lower() for email in os.getenv("ADMIN_EMAILS", "").split(",") if email.strip()
        }

    def get_admin_email(self, access_token: str | None) -> str | None:
        """Return the admin's email, or None when the session is missing or not an admin.

        Raises PermissionError when the user is logged in but not an admin.
        """
        if not self.admin_emails:
            raise AdminConfigError("관리자 이메일(ADMIN_EMAILS)이 설정되지 않았습니다.")
        if not access_token:
            return None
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
        if user.email.lower() not in self.admin_emails:
            raise PermissionError("관리자 계정이 아닙니다.")
        return user.email
