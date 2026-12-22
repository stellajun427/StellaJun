from ..entities.allocation_request import AllocationRequest
from .allocation_handler import AllocationError, AllocationHandler

MAX_SHARE = 0.15


class FairnessHandler(AllocationHandler):
    """No single district may receive more than 15% of the total."""

    def check(self, request: AllocationRequest, allocations: dict[str, int]) -> str:
        limit = int(request.total_cctv * MAX_SHARE)
        over = [gu for gu, count in allocations.items() if count > limit]
        if over:
            raise AllocationError(f"전체의 {MAX_SHARE:.0%}({limit}대)를 넘게 받은 자치구가 있습니다: {over}")
        return f"형평성 검증 통과: 한 구 최대 {max(allocations.values())}대 (상한 {limit}대)"
