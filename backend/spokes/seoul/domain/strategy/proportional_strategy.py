from ..model.allocation_request import AllocationRequest
from ..model.seoul_model import DistrictDemand
from .allocation_strategy import AllocationStrategy


class ProportionalStrategy(AllocationStrategy):
    """Allocate in proportion to each district's population."""

    def allocate(self, districts: list[DistrictDemand], request: AllocationRequest) -> dict[str, int]:
        return self.apportion({district.gu: float(district.population) for district in districts}, request)
