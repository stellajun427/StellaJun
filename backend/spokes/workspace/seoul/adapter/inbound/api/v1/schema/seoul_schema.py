from typing import Literal

from ......domain.entities.allocation_request import AllocationParams

MapColumn = Literal["occurrence_count", "crime_per_10000", "arrest_count", "cctv_count", "population"]


class AllocationSimulationRequest(AllocationParams):
    """POST /seoul/allocation 요청 본문: 시뮬레이션 설정 화면에서 보내는 값."""
