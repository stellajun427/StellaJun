from ...domain.entities.allocation_request import DemandWeights
from ...domain.entities.seoul_model import DistrictDemand
from ..ports.analysis_use_case import AnalysisUseCase


def _normalize(values: dict[str, float]) -> dict[str, float]:
    """Scale values to 0..1 (min -> 0, max -> 1). Equal values all become 0."""
    low, high = min(values.values()), max(values.values())
    if high == low:
        return {key: 0.0 for key in values}
    return {key: (value - low) / (high - low) for key, value in values.items()}


class AnalysisInteractor(AnalysisUseCase):
    def get_demands(self, districts: list[dict], weights: DemandWeights) -> list[DistrictDemand]:
        """Turn district indicators into one weighted demand score per district.

        Higher crime rate and population raise the score. Lower CCTV density and lower
        arrest rate also raise it, so those two are flipped with 1 - value.
        """
        crime_rate = _normalize({row["gu"]: row["crime_per_10000"] for row in districts})
        cctv_density = _normalize({row["gu"]: row["cctv_per_1000"] for row in districts})
        population = _normalize({row["gu"]: row["population"] for row in districts})
        arrest_rate = _normalize({row["gu"]: row["arrest_rate"] for row in districts})
        weight_sum = weights.crime_rate + weights.cctv_shortage + weights.population + weights.arrest_gap

        demands = []
        for row in districts:
            gu = row["gu"]
            score = (
                weights.crime_rate * crime_rate[gu]
                + weights.cctv_shortage * (1 - cctv_density[gu])
                + weights.population * population[gu]
                + weights.arrest_gap * (1 - arrest_rate[gu])
            ) / weight_sum
            demands.append(DistrictDemand(
                gu=gu,
                population=row["population"],
                demand_score=round(score, 4),
                cctv_count=row["cctv_count"],
                occurrence_count=row["occurrence_count"],
                arrest_count=row["arrest_count"],
            ))
        return demands
