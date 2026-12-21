import math
from typing import Any, Literal, Optional

from pydantic import BaseModel, Field


class SeoulModel(BaseModel):
    """One row of data/seoul_merged.csv: a district's merged CCTV, crime, population and police data."""

    gu: str = Field(min_length=1, description="자치구")
    cctv_count: int = Field(ge=0, description="CCTV 설치 대수 (2025)")
    occurrence_count: int = Field(ge=0, description="범죄 발생 건수 (2021)")
    arrest_count: int = Field(ge=0, description="범죄 검거 건수 (2021)")
    household_count: int = Field(ge=0, description="세대 수 (2025)")
    population: int = Field(gt=0, description="인구 (2025)")
    police_station_count: int = Field(ge=0, description="경찰서 수")


class District(SeoulModel):
    """A seoul_merged.csv row plus the indicators calculated from it."""

    cctv_per_1000: float
    crime_per_10000: float
    arrest_rate: float


class PoliceStation(BaseModel):
    name: str
    gu: str
    lat: float
    lng: float


# Assumption (not measured in the data): doubling a district's CCTVs resolves about
# ARREST_ELASTICITY * ln(2) = 21% of its unsolved crimes, with diminishing returns.
ARREST_ELASTICITY = 0.3


class DistrictDemand(BaseModel):
    """A district with the values the allocation strategies need."""

    gu: str
    population: int
    demand_score: float
    cctv_count: int = Field(gt=0)
    occurrence_count: int = Field(ge=0)
    arrest_count: int = Field(ge=0)

    def expected_arrests(self, new_cctv: int) -> float:
        """Arrests expected after adding new_cctv cameras: unsolved * elasticity * ln(1 + new / existing)."""
        unsolved = max(self.occurrence_count - self.arrest_count, 0)
        return self.arrest_count + unsolved * ARREST_ELASTICITY * math.log1p(new_cctv / self.cctv_count)


class MapLayer(BaseModel):
    key: str
    label: str
    unit: str


class DistrictMapProperties(BaseModel):
    gu: str
    values: dict[str, float]
    levels: dict[str, int]


class DistrictFeature(BaseModel):
    type: Literal["Feature"]
    geometry: dict[str, Any]
    properties: DistrictMapProperties


class DistrictFeatureCollection(BaseModel):
    type: Literal["FeatureCollection"]
    features: list[DistrictFeature]


class MapData(BaseModel):
    layers: list[MapLayer]
    colors: list[str]
    geojson: DistrictFeatureCollection


class CorrelationPair(BaseModel):
    x_key: str
    x_label: str
    y_key: str
    y_label: str
    r: float
    slope: float
    intercept: float


class CorrelationPoint(BaseModel):
    gu: str
    values: dict[str, float]


class CorrelationData(BaseModel):
    pairs: list[CorrelationPair]
    points: list[CorrelationPoint]


class CrimeTypeRow(BaseModel):
    gu: str
    clearance_rate: float
    rates: dict[str, Optional[float]]  # crime type -> arrests / occurrences * 100 (None when no occurrence)


class CrimeTypeData(BaseModel):
    year: int
    crime_types: list[str]
    rows: list[CrimeTypeRow]
