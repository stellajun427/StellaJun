from abc import ABC, abstractmethod

from ...domain.entities.crime_model import CrimeModel


class CrimeUseCase(ABC):
    """구별 범죄 원본 데이터를 읽고 저장하는 입력 포트."""

    @abstractmethod
    def read_crime_2021(self) -> list[CrimeModel]:
        """2021년 구별 범죄 발생·검거 건수를 읽는다."""

    @abstractmethod
    def save_crime_2021(self) -> list[CrimeModel]:
        """2021년 구별 범죄 건수를 crime_2021.csv로 저장한다."""
