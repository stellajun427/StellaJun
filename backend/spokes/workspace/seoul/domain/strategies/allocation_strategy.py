from abc import ABC, abstractmethod

from ..entities.allocation_request import AllocationRequest
from ..entities.seoul_model import DistrictDemand


class AllocationStrategy(ABC):
    """Split request.total_cctv among districts within the per-district minimum and maximum."""

    @abstractmethod
    def allocate(self, districts: list[DistrictDemand], request: AllocationRequest) -> dict[str, int]:
        ...

    @staticmethod
    def apportion(weights: dict[str, float], request: AllocationRequest) -> dict[str, int]:
        """Give every district the minimum, then split the rest by weight without exceeding the maximum."""
        minimum, maximum = request.minimum_per_district, request.maximum_per_district
        allocations = {gu: minimum for gu in weights}
        remaining = request.total_cctv - minimum * len(weights)
        if not any(weight > 0 for weight in weights.values()):
            weights = {gu: 1.0 for gu in weights}

        while remaining > 0:
            open_gus = [gu for gu in weights if allocations[gu] < maximum and weights[gu] > 0]
            if not open_gus:
                break
            weight_sum = sum(weights[gu] for gu in open_gus)
            shares = {gu: remaining * weights[gu] / weight_sum for gu in open_gus}
            added = 0
            for gu in open_gus:
                units = min(int(shares[gu]), maximum - allocations[gu])
                allocations[gu] += units
                added += units
            if added == 0:
                # Every share is below one unit: hand out single units by largest share.
                for gu in sorted(open_gus, key=lambda gu: shares[gu], reverse=True):
                    if added == remaining:
                        break
                    allocations[gu] += 1
                    added += 1
            remaining -= added
        return allocations
