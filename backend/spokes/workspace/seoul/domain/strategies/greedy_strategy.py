import heapq

from ..entities.allocation_request import AllocationRequest
from ..entities.seoul_model import DistrictDemand
from .allocation_strategy import AllocationStrategy


class GreedyStrategy(AllocationStrategy):
    """Add one CCTV at a time where the expected extra effect is largest.

    The extra effect of the next unit is demand_score / (allocated + 1), so each additional
    CCTV in the same district is worth a little less (diminishing returns).
    """

    def allocate(self, districts: list[DistrictDemand], request: AllocationRequest) -> dict[str, int]:
        allocations = {district.gu: request.minimum_per_district for district in districts}
        scores = {district.gu: district.demand_score for district in districts}
        remaining = request.total_cctv - request.minimum_per_district * len(districts)
        heap = [(-scores[gu] / (allocations[gu] + 1), gu) for gu in allocations if allocations[gu] < request.maximum_per_district]
        heapq.heapify(heap)
        while remaining > 0 and heap:
            _, gu = heapq.heappop(heap)
            allocations[gu] += 1
            remaining -= 1
            if allocations[gu] < request.maximum_per_district:
                heapq.heappush(heap, (-scores[gu] / (allocations[gu] + 1), gu))
        return allocations
