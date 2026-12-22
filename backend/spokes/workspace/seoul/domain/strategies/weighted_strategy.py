from ..entities.allocation_request import AllocationRequest
from ..entities.seoul_model import DistrictDemand
from .allocation_strategy import AllocationStrategy


class WeightedStrategy(AllocationStrategy):
    """Allocate in proportion to each district's weighted demand score."""

    def allocate(self, districts: list[DistrictDemand], request: AllocationRequest) -> dict[str, int]:
        return self.apportion({district.gu: district.demand_score for district in districts}, request)
