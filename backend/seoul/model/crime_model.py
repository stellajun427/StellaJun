from pydantic import BaseModel, Field


class CrimeModel(BaseModel):
    gu: str = Field(min_length=1)
    occurrence_count: int = Field(ge=0)
    arrest_count: int = Field(ge=0)
