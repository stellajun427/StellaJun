from pydantic import BaseModel

from ...domain.entities.allocation_request import StrategyName


class DistrictAllocation(BaseModel):
    gu: str
    demand_score: float
    allocated: int
    level: int  # 0..4, the district's 5-quantile level of allocated, for map coloring
    cctv_count: int  # existing CCTVs (2025)
    current_arrest_rate: float  # % (2021)
    expected_arrest_rate: float  # % after this allocation, under the ARREST_ELASTICITY assumption


class AllocationResult(BaseModel):
    year: int
    strategy: StrategyName
    total_cctv: int
    current_arrest_rate: float  # Seoul-wide %
    expected_arrest_rate: float  # Seoul-wide % after this allocation
    allocations: list[DistrictAllocation]
    checks: list[str]
