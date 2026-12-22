import re

from pydantic import BaseModel, Field, field_validator

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class ContactInfo(BaseModel):
    email: str


class ContactMessage(BaseModel):
    reply_to: str = Field(max_length=254)
    content: str = Field(min_length=1, max_length=5000)

    @field_validator("reply_to")
    @classmethod
    def check_email(cls, value: str) -> str:
        value = value.strip()
        if not EMAIL_PATTERN.match(value):
            raise ValueError("회신받을 이메일 형식이 올바르지 않습니다.")
        return value

    @field_validator("content")
    @classmethod
    def check_content(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("내용을 입력해 주세요.")
        return value.strip()


class ContactResult(BaseModel):
    sent: bool
    message: str


class ComposedMail(BaseModel):
    to: str = Field(max_length=254)
    subject: str = Field(min_length=1, max_length=200)
    content: str = Field(min_length=1, max_length=20000)

    @field_validator("to")
    @classmethod
    def check_to(cls, value: str) -> str:
        value = value.strip()
        if not EMAIL_PATTERN.match(value):
            raise ValueError("받는 사람 이메일 형식이 올바르지 않습니다.")
        return value

    @field_validator("subject", "content")
    @classmethod
    def check_text(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("제목과 내용을 입력해 주세요.")
        return value.strip()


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
