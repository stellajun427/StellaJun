from pydantic import BaseModel, Field, field_validator

from ......domain.constants.contact_constants import ContactConstants


class ContactMessage(BaseModel):
    """POST /contact 폼 입력."""

    reply_to: str = Field(max_length=254)
    content: str = Field(min_length=1, max_length=5000)

    @field_validator("reply_to")
    @classmethod
    def check_email(cls, value: str) -> str:
        value = value.strip()
        if not ContactConstants.EMAIL_PATTERN.match(value):
            raise ValueError("회신받을 이메일 형식이 올바르지 않습니다.")
        return value

    @field_validator("content")
    @classmethod
    def check_content(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("내용을 입력해 주세요.")
        return value.strip()


class ComposedMail(BaseModel):
    """POST /contact/admin/emails 요청 본문."""

    to: str = Field(max_length=254)
    subject: str = Field(min_length=1, max_length=200)
    content: str = Field(min_length=1, max_length=20000)

    @field_validator("to")
    @classmethod
    def check_to(cls, value: str) -> str:
        value = value.strip()
        if not ContactConstants.EMAIL_PATTERN.match(value):
            raise ValueError("받는 사람 이메일 형식이 올바르지 않습니다.")
        return value

    @field_validator("subject", "content")
    @classmethod
    def check_text(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("제목과 내용을 입력해 주세요.")
        return value.strip()


class AddressEntryRequest(BaseModel):
    """POST /contact/admin/address-book 요청 본문."""

    name: str = Field(min_length=1, max_length=50)
    email: str = Field(max_length=254)
    team: str | None = Field(default=None, max_length=50)
    role: str | None = Field(default=None, max_length=100)

    @field_validator("email")
    @classmethod
    def check_email(cls, value: str) -> str:
        value = value.strip()
        if not ContactConstants.EMAIL_PATTERN.match(value):
            raise ValueError("이메일 형식이 올바르지 않습니다.")
        return value

    @field_validator("name")
    @classmethod
    def check_name(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("이름을 입력해 주세요.")
        return value.strip()

    @field_validator("team", "role")
    @classmethod
    def blank_to_none(cls, value: str | None) -> str | None:
        return value.strip() or None if value is not None else None


class InviteRequest(BaseModel):
    """POST /contact/admin/invites 요청 본문. Resend 일괄 발송은 한 번에 100통까지."""

    entry_ids: list[int] = Field(min_length=1, max_length=100)


class PasswordSetupRequest(BaseModel):
    """POST /contact/invite 요청 본문."""

    token: str = Field(min_length=1, max_length=200)
    password: str = Field(min_length=ContactConstants.PASSWORD_MIN)

    @field_validator("password")
    @classmethod
    def check_password(cls, value: str) -> str:
        if len(value.encode()) > ContactConstants.PASSWORD_MAX_BYTES:
            raise ValueError("비밀번호가 너무 깁니다. 영문 기준 72자 이하로 정해 주세요.")
        return value
