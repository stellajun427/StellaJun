from pydantic import BaseModel


class FeatureEntity(BaseModel):
    """업로드한 피처 데이터 파일."""

    filename: str
    size: int
