from abc import ABC, abstractmethod

import folium
import pandas as pd

from ...domain.entities.allocation_request import AllocationParams
from ..dtos.allocation_dto import AllocationResult
from ..dtos.seoul_dto import CorrelationData, CrimeTypeData, District, MapData, PoliceStation


class SeoulUseCase(ABC):
    """자치구 데이터, 지도, CCTV 배분 시뮬레이션을 한곳에서 제공하는 입력 포트."""

    @abstractmethod
    def simulate_allocation(self, params: AllocationParams) -> AllocationResult:
        """화면 값으로 배분 요청을 만들고 구별 CCTV 배분 결과를 돌려준다."""

    @abstractmethod
    def merge_by_gu(self) -> pd.DataFrame:
        """CCTV·범죄·인구·경찰서 데이터를 구 기준 한 행으로 합친다."""

    @abstractmethod
    def save_merged(self) -> pd.DataFrame:
        """합친 데이터를 seoul_merged.csv로 저장한다."""

    @abstractmethod
    def draw_map(self, column: str = "occurrence_count") -> folium.Map:
        """지표별 5분위 지도를 그려 HTML로 저장한다."""

    @abstractmethod
    def render_map(self, column: str = "occurrence_count") -> str:
        """지도를 HTML 문서 문자열로 돌려준다."""

    @abstractmethod
    def get_map_data(self) -> MapData:
        """React 지도용 GeoJSON과 지표 값·분위를 돌려준다."""

    @abstractmethod
    def get_correlation(self) -> CorrelationData:
        """지표 쌍별 상관계수와 회귀선을 돌려준다."""

    @abstractmethod
    def get_crime_types(self) -> CrimeTypeData:
        """구별·범죄 유형별 검거율을 돌려준다."""

    @abstractmethod
    def get_districts(self) -> list[District]:
        """구별 합친 데이터와 계산 지표(CCTV 밀도, 범죄율, 검거율)를 돌려준다."""

    @abstractmethod
    def get_police_stations(self) -> list[PoliceStation]:
        """좌표가 있는 서울 경찰서 목록을 돌려준다."""
