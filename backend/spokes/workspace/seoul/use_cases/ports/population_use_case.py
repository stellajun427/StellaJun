from abc import ABC, abstractmethod

from ...domain.entities.population_model import PopulationModel


class PopulationUseCase(ABC):
    """구별 인구 원본 데이터를 읽고 저장하는 입력 포트."""

    @abstractmethod
    def read_population_2025(self) -> list[PopulationModel]:
        """2025년 구별 세대·인구 수를 읽는다."""

    @abstractmethod
    def save_population_2025(self) -> list[PopulationModel]:
        """2025년 구별 인구를 population_2025.csv로 저장한다."""
