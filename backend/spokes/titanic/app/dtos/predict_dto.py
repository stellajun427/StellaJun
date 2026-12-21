from pydantic import BaseModel


class PredictInputDto(BaseModel):
    gender: str
    age: float
    cabin_class: str


class PredictResultDto(BaseModel):
    survived: bool
    model: str
