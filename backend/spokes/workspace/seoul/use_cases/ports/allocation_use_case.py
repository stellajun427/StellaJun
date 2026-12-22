from abc import ABC, abstractmethod

from ...domain.entities.allocation_request import AllocationRequest
from ...domain.entities.seoul_model import DistrictDemand
from ..dtos.allocation_dto import AllocationResult


class AllocationUseCase(ABC):
    """선택한 전략으로 CCTV를 배분하고 핸들러 체인으로 검증하는 입력 포트."""

    @abstractmethod
    def allocate(self, request: AllocationRequest, districts: list[DistrictDemand]) -> AllocationResult:
        """구별 배분 수량과 현재·예상 검거율을 돌려준다."""
