from pydantic import BaseModel, ConfigDict


class SajuVo(BaseModel):
    """사주 네 기둥(연주·월주·일주·시주). 한 번 계산하면 바뀌지 않는 값 객체."""

    model_config = ConfigDict(frozen=True)

    year: str
    month: str
    day: str
    hour: str
