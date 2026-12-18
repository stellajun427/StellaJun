import os

import resend

from ..model.contact_model import ComposedMail
from .contact_service import ContactConfigError

PAGE_SIZE = 20
MAX_EMAILS = 1000  # Resend lists 100 at a time; stop after this many


class MailAdminService:
    """Read Resend's sent-email log and send mail written by an admin.

    Listing needs a Resend API key with Full access (a Sending-access key can only send).
    """

    def __init__(self):
        self.api_key = os.getenv("RESEND_API_KEY", "").strip()
        self.mail_from = os.getenv("MAIL_FROM", "").strip()
        if not self.api_key:
            raise ContactConfigError("RESEND_API_KEY가 설정되지 않았습니다.")
        resend.api_key = self.api_key

    @staticmethod
    def _as_list(value) -> list[str]:
        if not value:
            return []
        return [value] if isinstance(value, str) else list(value)

    def _summary(self, email: dict) -> dict:
        return {
            "id": email["id"],
            "created_at": email.get("created_at", ""),
            "sender": email.get("from", ""),
            "to": self._as_list(email.get("to")),
            "subject": email.get("subject") or "(제목 없음)",
            "status": email.get("last_event") or "",
        }

    def list_emails(self, page: int) -> dict:
        """All sent emails, newest first, sliced into pages of PAGE_SIZE."""
        emails, after = [], None
        while len(emails) < MAX_EMAILS:
            params: resend.Emails.ListParams = {"limit": 100}
            if after:
                params["after"] = after
            response = resend.Emails.list(params)
            batch = response.get("data", [])
            emails.extend(batch)
            if not response.get("has_more") or not batch:
                break
            after = batch[-1]["id"]
        total = len(emails)
        start = (page - 1) * PAGE_SIZE
        return {
            "page": page,
            "page_size": PAGE_SIZE,
            "total": total,
            "items": [self._summary(email) for email in emails[start:start + PAGE_SIZE]],
        }

    def get_email(self, email_id: str) -> dict:
        email = resend.Emails.get(email_id)
        return {
            **self._summary(email),
            "reply_to": self._as_list(email.get("reply_to")),
            "text": email.get("text") or "",
            "html": email.get("html") or "",
        }

    def send(self, mail: ComposedMail) -> str:
        if not self.mail_from:
            raise ContactConfigError("MAIL_FROM이 설정되지 않았습니다.")
        response = resend.Emails.send({
            "from": self.mail_from,
            "to": [mail.to],
            "subject": mail.subject,
            "text": mail.content,
        })
        return response["id"]
