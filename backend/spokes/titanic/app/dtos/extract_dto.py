from pydantic import BaseModel


class SummaryStatsDto(BaseModel):
    train_count: int
    test_count: int
    survivor_count: int
    survival_rate: float


class OutlierDto(BaseModel):
    count: int
    lower: float
    upper: float


class FeatureStatDto(BaseModel):
    key: str
    dtype: str
    missing: int
    missing_rate: float
    outliers: OutlierDto | None = None


class ScaleDto(BaseModel):
    column: str
    scale: str


class PreprocessRowDto(BaseModel):
    values: dict[str, str | None]
    changed: list[str]


class PreprocessResultDto(BaseModel):
    before_count: int
    after_count: int
    selected_count: int
    excluded_count: int
    filled_count: int
    columns: list[str]
    scales: list[ScaleDto]
    rows: list[PreprocessRowDto]
