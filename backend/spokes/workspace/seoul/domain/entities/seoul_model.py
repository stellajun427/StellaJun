import math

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
