from pydantic import BaseModel

from ..vos.saju_vo import SajuVo


class SajuEntity(BaseModel):
    """한 사람의 사주: 네 기둥과 일간의 오행 풀이."""

    pillars: SajuVo
    element: str
    interpretation: str
