from ...domain.constants.contact_constants import ContactConstants
from ...domain.exceptions.contact_exception import ContactConfigError
from ..dtos.contact_dto import ComposedMailDto, MailDetail, MailPage, MailSettingsDto, OutgoingMailDto
from ..ports.input.mail_admin_use_case import MailAdminUseCase
from ..ports.output.contact_gateway_port import ContactGatewayPort


class MailAdminInteractor(MailAdminUseCase):
    """보낸 메일 목록은 Resend Full access 키가 있어야 읽을 수 있다 (발송 전용 키는 보내기만 된다)."""

    def __init__(self, contact_gateway: ContactGatewayPort):
        self.contact_gateway = contact_gateway

    def _settings(self) -> MailSettingsDto:
        settings = self.contact_gateway.settings()
        if not settings.api_key:
            raise ContactConfigError("RESEND_API_KEY가 설정되지 않았습니다.")
        return settings

    def list_emails(self, page: int) -> MailPage:
        self._settings()
        emails = self.contact_gateway.list_emails(ContactConstants.MAX_EMAILS)
        start = (page - 1) * ContactConstants.PAGE_SIZE
        return MailPage(
            page=page,
            page_size=ContactConstants.PAGE_SIZE,
            total=len(emails),
            items=emails[start:start + ContactConstants.PAGE_SIZE],
        )

    def get_email(self, email_id: str) -> MailDetail:
        self._settings()
        return self.contact_gateway.get_email(email_id)

    def send(self, mail: ComposedMailDto) -> str:
        settings = self._settings()
        if not settings.mail_from:
            raise ContactConfigError("MAIL_FROM이 설정되지 않았습니다.")
        return self.contact_gateway.send(OutgoingMailDto(
            sender=settings.mail_from, to=[mail.to], subject=mail.subject, text=mail.content,
        ))
