import pandas as pd

from ...domain.handler.allocation_handler import AllocationError
from ...domain.handler.budget_handler import BudgetHandler
from ...domain.handler.constraint_handler import ConstraintHandler
from ...domain.handler.fairness_handler import FairnessHandler
from ...domain.entities.allocation_request import AllocationRequest
from ...domain.entities.seoul_model import DistrictDemand
from ...domain.strategies.allocation_strategy import AllocationStrategy
from ...domain.strategies.arrest_rate_strategy import ArrestRateStrategy
from ...domain.strategies.equal_strategy import EqualStrategy
from ...domain.strategies.genetic_strategy import GeneticStrategy
from ...domain.strategies.greedy_strategy import GreedyStrategy
from ...domain.strategies.integer_programming_strategy import IntegerProgrammingStrategy
from ...domain.strategies.proportional_strategy import ProportionalStrategy
from ...domain.strategies.weighted_strategy import WeightedStrategy
from ..dtos.allocation_dto import AllocationResult, DistrictAllocation
from ..ports.allocation_use_case import AllocationUseCase

STRATEGIES: dict[str, AllocationStrategy] = {
    "equal": EqualStrategy(),
    "proportional": ProportionalStrategy(),
    "weighted": WeightedStrategy(),
    "greedy": GreedyStrategy(),
    "integer_programming": IntegerProgrammingStrategy(),
    "genetic": GeneticStrategy(),
    "arrest_rate": ArrestRateStrategy(),
}


class AllocationInteractor(AllocationUseCase):
    def allocate(self, request: AllocationRequest, districts: list[DistrictDemand]) -> AllocationResult:
        """Run the selected strategy, then validate the result through the handler chain."""
        count = len(districts)
        lowest, highest = request.minimum_per_district * count, request.maximum_per_district * count
        if not lowest <= request.total_cctv <= highest:
            raise AllocationError(
                f"{count}개 구에 구별 {request.minimum_per_district}~{request.maximum_per_district}대로는 "
                f"{lowest}~{highest}대만 배분할 수 있습니다. (요청 {request.total_cctv}대)"
            )

        allocations = STRATEGIES[request.strategy].allocate(districts, request)

        chain = BudgetHandler()
        chain.set_next(ConstraintHandler()).set_next(FairnessHandler())
        checks = chain.handle(request, allocations)

        scores = {district.gu: district.demand_score for district in districts}
        counts = pd.Series(allocations)
        if counts.nunique() == 1:  # every district got the same count: one middle level
            levels = {gu: 2 for gu in allocations}
        else:
            levels = pd.qcut(counts.rank(method="min"), 5, labels=False, duplicates="drop").astype(int).to_dict()
        by_gu = {district.gu: district for district in districts}
        occurrences = sum(district.occurrence_count for district in districts)
        current_arrests = sum(district.arrest_count for district in districts)
        expected = {gu: by_gu[gu].expected_arrests(count) for gu, count in allocations.items()}

        def rate(arrests: float, occurrence: int) -> float:
            return round(arrests / occurrence * 100, 2) if occurrence else 0.0

        return AllocationResult(
            year=request.year,
            strategy=request.strategy,
            total_cctv=request.total_cctv,
            current_arrest_rate=rate(current_arrests, occurrences),
            expected_arrest_rate=rate(sum(expected.values()), occurrences),
            allocations=sorted(
                (
                    DistrictAllocation(
                        gu=gu,
                        demand_score=scores[gu],
                        allocated=count,
                        level=levels[gu],
                        cctv_count=by_gu[gu].cctv_count,
                        current_arrest_rate=rate(by_gu[gu].arrest_count, by_gu[gu].occurrence_count),
                        expected_arrest_rate=rate(expected[gu], by_gu[gu].occurrence_count),
                    )
                    for gu, count in allocations.items()
                ),
                key=lambda row: (-row.allocated, -row.demand_score),
            ),
            checks=checks,
        )
