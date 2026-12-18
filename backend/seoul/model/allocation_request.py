from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

StrategyName = Literal["equal", "proportional", "weighted", "greedy", "integer_programming", "genetic", "arrest_rate"]


class DemandWeights(BaseModel):
    """Weights of the four indicators that make up a district's demand score."""

    crime_rate: float = Field(0.4, ge=0)
    cctv_shortage: float = Field(0.3, ge=0)
    population: float = Field(0.2, ge=0)
    arrest_gap: float = Field(0.1, ge=0)

    @model_validator(mode="after")
    def check_total(self) -> "DemandWeights":
        if self.crime_rate + self.cctv_shortage + self.population + self.arrest_gap <= 0:
            raise ValueError("가중치 합은 0보다 커야 합니다.")
        return self


class AllocationRequest(BaseModel):
    year: int = Field(2027, ge=2000, le=2100)
    total_cctv: int = Field(1000, gt=0, le=100_000)
    minimum_per_district: int = Field(10, ge=0)
    maximum_per_district: int = Field(150, gt=0)
    strategy: StrategyName = "integer_programming"
    weights: DemandWeights = Field(default_factory=DemandWeights)

    @model_validator(mode="after")
    def check_range(self) -> "AllocationRequest":
        if self.minimum_per_district > self.maximum_per_district:
            raise ValueError("구별 최소 대수는 최대 대수보다 클 수 없습니다.")
        return self


class AllocationParams(BaseModel):
    """Values the screen sends. Anything left out keeps the builder's default."""

    year: Optional[int] = None
    total_cctv: Optional[int] = None
    minimum_per_district: Optional[int] = None
    maximum_per_district: Optional[int] = None
    strategy: Optional[StrategyName] = None
    weights: Optional[DemandWeights] = None
