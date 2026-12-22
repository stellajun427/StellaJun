from datetime import date, time

from pydantic import BaseModel


class SajuSchema(BaseModel):
    """POST /saju 요청 본문."""

    birth_date: date
    birth_time: time
