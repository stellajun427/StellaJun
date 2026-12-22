from pydantic import BaseModel


class LoginDto(BaseModel):
    """GET /login 응답."""

    message: str
