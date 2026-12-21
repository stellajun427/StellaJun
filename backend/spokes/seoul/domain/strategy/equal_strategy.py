from ..model.allocation_request import AllocationRequest
from ..model.seoul_model import DistrictDemand
from .allocation_strategy import AllocationStrategy


class EqualStrategy(AllocationStrategy):
    """Give every district the same number of CCTVs."""

    def allocate(self, districts: list[DistrictDemand], request: AllocationRequest) -> dict[str, int]:
        return self.apportion({district.gu: 1.0 for district in districts}, request)
