from ..entities.allocation_request import AllocationParams, AllocationRequest, DemandWeights, StrategyName


class AllocationBuilder:
    """Collect allocation conditions step by step and build one AllocationRequest."""

    def __init__(self):
        self._fields: dict = {}

    def set_year(self, year: int) -> "AllocationBuilder":
        self._fields["year"] = year
        return self

    def set_total_cctv(self, total_cctv: int) -> "AllocationBuilder":
        self._fields["total_cctv"] = total_cctv
        return self

    def set_minimum_per_district(self, minimum: int) -> "AllocationBuilder":
        self._fields["minimum_per_district"] = minimum
        return self

    def set_maximum_per_district(self, maximum: int) -> "AllocationBuilder":
        self._fields["maximum_per_district"] = maximum
        return self

    def set_strategy(self, strategy: StrategyName) -> "AllocationBuilder":
        self._fields["strategy"] = strategy
        return self

    def set_weights(self, weights: DemandWeights) -> "AllocationBuilder":
        self._fields["weights"] = weights
        return self

    def set_params(self, params: AllocationParams) -> "AllocationBuilder":
        """Apply every value the screen sent, one setter per property. Missing values keep their defaults."""
        setters = {
            "year": self.set_year,
            "total_cctv": self.set_total_cctv,
            "minimum_per_district": self.set_minimum_per_district,
            "maximum_per_district": self.set_maximum_per_district,
            "strategy": self.set_strategy,
            "weights": self.set_weights,
        }
        for name, value in params:
            if value is not None:
                setters[name](value)
        return self

    def build(self) -> AllocationRequest:
        return AllocationRequest(**self._fields)
