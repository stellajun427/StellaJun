from ..entities.allocation_request import AllocationRequest
from ..entities.seoul_model import DistrictDemand
from .allocation_strategy import AllocationStrategy


class IntegerProgrammingStrategy(AllocationStrategy):
    """Solve: maximize sum(score_i * x_i) s.t. sum(x_i) = total, min <= x_i <= max, x_i integer.

    With a linear objective and only per-district bounds, the optimum is exact without a solver:
    give every district the minimum, then fill the highest-scoring districts up to the maximum.
    """

    def allocate(self, districts: list[DistrictDemand], request: AllocationRequest) -> dict[str, int]:
        allocations = {district.gu: request.minimum_per_district for district in districts}
        remaining = request.total_cctv - request.minimum_per_district * len(districts)
        for district in sorted(districts, key=lambda district: district.demand_score, reverse=True):
            units = min(remaining, request.maximum_per_district - allocations[district.gu])
            allocations[district.gu] += units
            remaining -= units
        return allocations
