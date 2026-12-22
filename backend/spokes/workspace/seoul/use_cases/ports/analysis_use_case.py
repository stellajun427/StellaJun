from abc import ABC, abstractmethod

from ...domain.entities.allocation_request import DemandWeights
from ...domain.entities.seoul_model import DistrictDemand


class AnalysisUseCase(ABC):
    """구별 지표를 가중치로 합쳐 수요 점수를 계산하는 입력 포트."""

    @abstractmethod
    def get_demands(self, districts: list[dict], weights: DemandWeights) -> list[DistrictDemand]:
        """구마다 0~1 수요 점수를 붙여 돌려준다."""
