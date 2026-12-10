from datetime import date, time

from pydantic import BaseModel


class SajuRequest(BaseModel):
    birth_date: date
    birth_time: time
