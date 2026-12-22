from ..entities.allocation_request import AllocationRequest
from .allocation_handler import AllocationError, AllocationHandler


class ConstraintHandler(AllocationHandler):
    """Every district must stay within the per-district minimum and maximum."""

    def check(self, request: AllocationRequest, allocations: dict[str, int]) -> str:
        broken = [
            gu for gu, count in allocations.items()
            if not request.minimum_per_district <= count <= request.maximum_per_district
        ]
        if broken:
            raise AllocationError(f"구별 한도를 벗어난 자치구가 있습니다: {broken}")
        return f"지역별 제약 검증 통과: 모든 구 {request.minimum_per_district}~{request.maximum_per_district}대"
