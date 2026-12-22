from abc import ABC, abstractmethod
from pathlib import Path


class SajuGatewayPort(ABC):
    """음력 달력 원본 데이터를 외부에서 받아 저장하는 출력 포트."""

    @abstractmethod
    def download_lunar_calendar(
        self,
        start_year: int = 1970,
        end_year: int = 2020,
        filename: str = "lunar_calendar_1970_2020.csv",
    ) -> Path:
        """연도 범위의 양력·음력 대응표를 CSV로 저장하고 파일 경로를 돌려준다."""
