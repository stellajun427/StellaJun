import base64
import os
from pathlib import Path

import resend

from ....use_cases.dtos.contact_dto import MailDetail, MailSettingsDto, MailSummary, OutgoingMailDto
from ....use_cases.ports.output.contact_gateway_port import ContactGatewayPort
from ..mapper.contact_mapper import ContactMapper


class ContactGateway(ContactGatewayPort):
    """Resend로 메일을 보내고 보낸 메일 기록을 읽는다.

    설정은 backend/.env에서 요청마다 읽는다: RESEND_API_KEY, MAIL_TO, MAIL_FROM
    (MAIL_FROM은 Resend에서 인증한 도메인의 주소. onboarding@resend.dev는 Resend 계정 본인 메일로만 간다).
    """

    def __init__(self, contact_mapper: ContactMapper | None = None):
        self.contact_mapper = contact_mapper or ContactMapper()

    def settings(self) -> MailSettingsDto:
        return MailSettingsDto(
            mail_to=os.getenv("MAIL_TO", "").strip(),
            mail_from=os.getenv("MAIL_FROM", "").strip(),
            api_key=os.getenv("RESEND_API_KEY", "").strip(),
        )

    def _connect(self) -> None:
        resend.api_key = self.settings().api_key

    def send(self, mail: OutgoingMailDto) -> str:
        self._connect()
        params: resend.Emails.SendParams = {"from": mail.sender, "to": mail.to}
        if mail.reply_to is not None:
            params["reply_to"] = mail.reply_to
        params["subject"] = mail.subject
        params["text"] = mail.text
        if mail.attachments is not None:
            params["attachments"] = [
                {"filename": Path(name).name, "content": base64.b64encode(data).decode()}
                for name, data in mail.attachments
            ]
        return resend.Emails.send(params)["id"]

    def send_batch(self, mails: list[OutgoingMailDto]) -> list[str]:
        self._connect()
        params: list[resend.Emails.SendParams] = [
            {"from": mail.sender, "to": mail.to, "subject": mail.subject, "text": mail.text} for mail in mails
        ]
        return [item["id"] for item in resend.Batch.send(params)["data"]]

    def list_emails(self, max_emails: int) -> list[MailSummary]:
        self._connect()
        emails, after = [], None
        while len(emails) < max_emails:
            params: resend.Emails.ListParams = {"limit": 100}
            if after:
                params["after"] = after
            response = resend.Emails.list(params)
            batch = response.get("data", [])
            emails.extend(batch)
            if not response.get("has_more") or not batch:
                break
            after = batch[-1]["id"]
        return [self.contact_mapper.summary(email) for email in emails]

    def get_email(self, email_id: str) -> MailDetail:
        self._connect()
        return self.contact_mapper.detail(resend.Emails.get(email_id))
