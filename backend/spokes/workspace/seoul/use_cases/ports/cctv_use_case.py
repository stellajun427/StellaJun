from abc import ABC, abstractmethod

from ...domain.entities.cctv_model import CctvModel


class CctvUseCase(ABC):
    """구별 CCTV 원본 데이터를 읽고 저장하는 입력 포트."""

    @abstractmethod
    def read_cctv_2025(self) -> list[CctvModel]:
        """cctv.xlsx에서 2025년 구별 CCTV 수를 읽는다."""

    @abstractmethod
    def save_cctv_2025(self) -> list[CctvModel]:
        """2025년 구별 CCTV 수를 cctv_2025.csv로 저장한다."""
