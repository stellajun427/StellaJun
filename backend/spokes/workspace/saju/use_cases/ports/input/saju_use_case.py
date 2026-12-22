from abc import ABC, abstractmethod

from ...dtos.saju_dto import SajuDto, SajuResultDto


class SajuUseCase(ABC):
    """생년월일·시각으로 사주를 풀이하는 입력 포트."""

    @abstractmethod
    def calculate(self, data: SajuDto) -> SajuResultDto:
        """사주 네 기둥과 일간의 오행 풀이를 돌려준다."""
