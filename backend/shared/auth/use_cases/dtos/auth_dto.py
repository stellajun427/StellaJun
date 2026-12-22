from pydantic import BaseModel


class AuthDto(BaseModel):
    """GET /auth 응답."""

    message: str
