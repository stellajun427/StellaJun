from pydantic import BaseModel


class FeatureDto(BaseModel):
    """GET /feature 응답."""

    message: str


class FeatureUploadDto(BaseModel):
    """업로드 결과."""

    filename: str
    size: int
