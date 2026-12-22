from pydantic import BaseModel, Field


class CctvModel(BaseModel):
    gu: str = Field(min_length=1)
    cctv_count: int = Field(ge=0)
