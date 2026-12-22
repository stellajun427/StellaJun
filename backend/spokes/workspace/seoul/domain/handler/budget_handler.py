from ..entities.allocation_request import AllocationRequest
from .allocation_handler import AllocationError, AllocationHandler


class BudgetHandler(AllocationHandler):
    """The allocations must add up to exactly the requested total."""

    def check(self, request: AllocationRequest, allocations: dict[str, int]) -> str:
        total = sum(allocations.values())
        if total != request.total_cctv:
            raise AllocationError(f"배분 합계 {total}대가 목표 {request.total_cctv}대와 다릅니다.")
        return f"총량 검증 통과: {total}대"
