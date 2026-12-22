from typing import Any, Literal, Optional

from pydantic import BaseModel

from ...domain.entities.seoul_model import SeoulModel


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
