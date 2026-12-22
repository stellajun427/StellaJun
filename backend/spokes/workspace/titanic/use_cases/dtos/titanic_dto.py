from pydantic import BaseModel


class ModelScoreDto(BaseModel):
    name: str
    mean: float
    std: float
