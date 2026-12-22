from ...domain.entities.contact_entity import ContactEntity
from ...domain.exceptions.contact_exception import ContactConfigError
from ...domain.services.contact_service import ContactService
from ..dtos.contact_dto import ContactDto, OutgoingMailDto
from ..ports.input.contact_use_case import ContactUseCase
from ..ports.output.contact_gateway_port import ContactGatewayPort


class ContactInteractor(ContactUseCase):
    def __init__(self, contact_gateway: ContactGatewayPort, contact_service: ContactService | None = None):
        self.contact_gateway = contact_gateway
        self.contact_service = contact_service or ContactService()

    def get_recipient(self) -> str:
        mail_to = self.contact_gateway.settings().mail_to
        if not mail_to:
            raise ContactConfigError("받는 메일 주소(MAIL_TO)가 설정되지 않았습니다.")
        return mail_to

    def send(self, message: ContactDto, files: list[tuple[str, bytes]]) -> None:
        recipient = self.get_recipient()
        settings = self.contact_gateway.settings()
        if not (settings.api_key and settings.mail_from):
            raise ContactConfigError("메일 발송 설정(RESEND_API_KEY, MAIL_FROM)이 없습니다.")
        self.contact_service.check_files(files)
        contact = ContactEntity(**message.model_dump())
        self.contact_gateway.send(OutgoingMailDto(
            sender=settings.mail_from,
            to=[recipient],
            reply_to=contact.reply_to,
            subject=self.contact_service.subject(contact),
            text=self.contact_service.text(contact),
            attachments=files,
        ))
