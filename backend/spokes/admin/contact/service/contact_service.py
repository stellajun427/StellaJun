import base64
import os
from pathlib import Path

import resend

from ..model.contact_model import ContactMessage

MAX_FILES = 3
MAX_FILE_BYTES = 10 * 1024 * 1024
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".pdf", ".txt", ".doc", ".docx", ".hwp"}


class ContactConfigError(Exception):
    """Mail settings are missing from backend/.env."""


class ContactService:
    """Send a visitor's message to the site owner's mailbox with Resend.

    Settings come from backend/.env: RESEND_API_KEY, MAIL_TO, and MAIL_FROM (an address on a
    domain verified in Resend; onboarding@resend.dev works only for the Resend account's own email).
    The visitor's address goes in Reply-To.
    """

    def __init__(self):
        self.mail_to = os.getenv("MAIL_TO", "").strip()
        self.mail_from = os.getenv("MAIL_FROM", "").strip()
        self.api_key = os.getenv("RESEND_API_KEY", "").strip()

    def get_recipient(self) -> str:
        if not self.mail_to:
            raise ContactConfigError("받는 메일 주소(MAIL_TO)가 설정되지 않았습니다.")
        return self.mail_to

    @staticmethod
    def check_files(files: list[tuple[str, bytes]]) -> None:
        if len(files) > MAX_FILES:
            raise ValueError(f"첨부파일은 최대 {MAX_FILES}개까지 보낼 수 있습니다.")
        for name, data in files:
            if Path(name).suffix.lower() not in ALLOWED_EXTENSIONS:
                raise ValueError(f"{name}: 이미지 또는 PDF/TXT/DOC/HWP 파일만 첨부할 수 있습니다.")
            if len(data) > MAX_FILE_BYTES:
                raise ValueError(f"{name}: 파일 하나는 10MB를 넘을 수 없습니다.")

    def send(self, message: ContactMessage, files: list[tuple[str, bytes]]) -> None:
        recipient = self.get_recipient()
        if not (self.api_key and self.mail_from):
            raise ContactConfigError("메일 발송 설정(RESEND_API_KEY, MAIL_FROM)이 없습니다.")
        self.check_files(files)

        resend.api_key = self.api_key
        resend.Emails.send({
            "from": self.mail_from,
            "to": [recipient],
            "reply_to": message.reply_to,
            "subject": f"[StellaJun] {message.reply_to} 님의 메일",
            "text": f"회신 주소: {message.reply_to}\n\n{message.content}",
            "attachments": [
                {"filename": Path(name).name, "content": base64.b64encode(data).decode()}
                for name, data in files
            ],
        })
