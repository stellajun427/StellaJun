from pydantic import BaseModel


class ContactEntity(BaseModel):
    """방문자가 보낸 문의: 회신 주소와 내용."""

    reply_to: str
    content: str
