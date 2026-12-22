from typing import Optional

from ..entities.allocation_request import AllocationRequest


class AllocationError(ValueError):
    """Raised when an allocation request or its result breaks a rule."""


class AllocationHandler:
    """One link of the validation chain: check, then pass the allocation to the next handler."""

    def __init__(self):
        self._next: Optional["AllocationHandler"] = None

    def set_next(self, handler: "AllocationHandler") -> "AllocationHandler":
        self._next = handler
        return handler

    def handle(self, request: AllocationRequest, allocations: dict[str, int]) -> list[str]:
        checks = [self.check(request, allocations)]
        if self._next:
            checks += self._next.handle(request, allocations)
        return checks

    def check(self, request: AllocationRequest, allocations: dict[str, int]) -> str:
        """Return a short success message, or raise AllocationError."""
        raise NotImplementedError
