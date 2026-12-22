from abc import ABC, abstractmethod

import pandas as pd


class GMapUseCase(ABC):
    """경찰서 이름을 Google Maps로 지오코딩하는 입력 포트."""

    @abstractmethod
    def extract_police_station(self, crime: pd.DataFrame) -> pd.DataFrame:
        """관서명마다 자치구·주소·위도·경도를 붙인다."""

    @abstractmethod
    def save_police_station(self) -> pd.DataFrame:
        """서울 경찰서 전체를 지오코딩해 police_station.csv로 저장한다."""
