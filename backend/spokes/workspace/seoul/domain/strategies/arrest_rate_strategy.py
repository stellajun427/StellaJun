import heapq

from ..entities.allocation_request import AllocationRequest
from ..entities.seoul_model import DistrictDemand
from .allocation_strategy import AllocationStrategy


class ArrestRateStrategy(AllocationStrategy):
    """Maximize Seoul's expected arrest rate.

    Total occurrences are fixed, so maximizing the rate means maximizing total expected arrests.
    Each district's expected arrests (DistrictDemand.expected_arrests) is concave in the number
    of new CCTVs, so giving one unit at a time to the district with the largest extra arrests
    is the exact optimum within the total and per-district limits.
    """

    def allocate(self, districts: list[DistrictDemand], request: AllocationRequest) -> dict[str, int]:
        by_gu = {district.gu: district for district in districts}
        allocations = {district.gu: request.minimum_per_district for district in districts}
        remaining = request.total_cctv - request.minimum_per_district * len(districts)

        def gain(gu: str) -> float:
            count = allocations[gu]
            return by_gu[gu].expected_arrests(count + 1) - by_gu[gu].expected_arrests(count)

        heap = [(-gain(gu), gu) for gu in allocations if allocations[gu] < request.maximum_per_district]
        heapq.heapify(heap)
        while remaining > 0 and heap:
            _, gu = heapq.heappop(heap)
            allocations[gu] += 1
            remaining -= 1
            if allocations[gu] < request.maximum_per_district:
                heapq.heappush(heap, (-gain(gu), gu))
        return allocations
