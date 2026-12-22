from datetime import date, time

from pydantic import BaseModel


class SajuDto(BaseModel):
    """사주 계산 입력: 양력 생년월일과 한국 시각."""

    birth_date: date
    birth_time: time


class SajuPillarsDto(BaseModel):
    year: str
    month: str
    day: str
    hour: str


class SajuResultDto(BaseModel):
    pillars: SajuPillarsDto
    element: str
    interpretation: str
