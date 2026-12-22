from pydantic import BaseModel


class ContactDto(BaseModel):
    """문의 메일 입력."""

    reply_to: str
    content: str


class ComposedMailDto(BaseModel):
    """관리자가 쓴 메일 입력."""

    to: str
    subject: str
    content: str


class MailSettingsDto(BaseModel):
    """backend/.env의 메일 설정. 빈 값은 ''."""

    mail_to: str
    mail_from: str
    api_key: str


class OutgoingMailDto(BaseModel):
    """메일 서버로 보낼 메일. reply_to·attachments가 None이면 보내지 않는다."""

    sender: str
    to: list[str]
    subject: str
    text: str
    reply_to: str | None = None
    attachments: list[tuple[str, bytes]] | None = None


class ContactInfo(BaseModel):
    email: str


class ContactResult(BaseModel):
    sent: bool
    message: str


class MailSummary(BaseModel):
    id: str
    created_at: str
    sender: str
    to: list[str]
    subject: str
    status: str


class MailPage(BaseModel):
    page: int
    page_size: int
    total: int
    items: list[MailSummary]


class MailDetail(MailSummary):
    reply_to: list[str]
    text: str
    html: str


class MailSendResult(BaseModel):
    id: str


class AddressEntryDto(BaseModel):
    """주소록에 추가할 사람."""

    name: str
    email: str
    team: str | None = None
    role: str | None = None


class AddressEntry(AddressEntryDto):
    """주소록 한 줄 (public.users)."""

    id: int


class AddressBook(BaseModel):
    items: list[AddressEntry]
