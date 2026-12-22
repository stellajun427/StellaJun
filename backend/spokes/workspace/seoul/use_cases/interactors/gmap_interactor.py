import os
from pathlib import Path

import googlemaps
import pandas as pd
from dotenv import load_dotenv

from ..ports.gmap_use_case import GMapUseCase

load_dotenv(dotenv_path=Path(__file__).resolve().parents[5] / ".env")

DATA_DIR = Path(__file__).resolve().parents[2] / "data"
POLICE_STATION_FILE = DATA_DIR / "police_station.csv"
SEOUL_POLICE_STATIONS = [
    "중부서", "종로서", "남대문서", "서대문서", "혜화서", "용산서", "성북서", "동대문서",
    "마포서", "영등포서", "성동서", "동작서", "광진서", "서부서", "강북서", "금천서",
    "중랑서", "강남서", "관악서", "강서서", "강동서", "종암서", "구로서", "서초서",
    "양천서", "송파서", "노원서", "방배서", "은평서", "도봉서", "수서서",
]


class GoogleMapSingleton:
    """Return one shared googlemaps client for the whole process."""

    _instance = None

    def __new__(cls):
        if cls._instance is None:
            api_key = os.getenv("GOOGLE_MAPS_API_KEY")
            if not api_key:
                raise RuntimeError("GOOGLE_MAPS_API_KEY 환경변수가 설정되지 않았습니다.")
            cls._instance = googlemaps.Client(key=api_key)
        return cls._instance


class GMapInteractor(GMapUseCase):

    def __init__(self):
        pass

    def extract_police_station(self, crime: pd.DataFrame) -> pd.DataFrame:
        print(f"------------ update_crime 실행 ------------")
        station_names = [] # 경찰서 관서명 리스트
        for name in crime['관서명']:
            station_names.append('서울' + str(name[:-1]) + '경찰서')
        print(f"🔥💧경찰서 관서명 리스트: {station_names}")
        station_addrs = []
        station_lats = []
        station_lngs = []
        gmaps1 =  GoogleMapSingleton()
        gmaps2 =  GoogleMapSingleton()
        if gmaps1 is gmaps2:
            print("동일한 객체 입니다.")
        else:
            print("다른 객체 입니다.")
        gmaps = GoogleMapSingleton() # 구글맵 객체 생성
        for name in station_names:
            tmp = gmaps.geocode(name, language = 'ko')
            print(f"""{name}의 검색 결과: {tmp[0].get("formatted_address")}""")
            station_addrs.append(tmp[0].get("formatted_address"))
            tmp_loc = tmp[0].get("geometry")
            station_lats.append(tmp_loc['location']['lat'])
            station_lngs.append(tmp_loc['location']['lng'])
            print(f"{name} 위도: {tmp_loc['location']['lat']}, 경도: {tmp_loc['location']['lng']}")
        print(f"🔥💧경찰서 위도 리스트: {station_lats}")
        print(f"🔥💧경찰서 경도 리스트: {station_lngs}")
        print(f"🔥💧자치구 리스트: {station_addrs}")
        gu_names = []
        for addr, lat, lng in zip(station_addrs, station_lats, station_lngs):
            tmp = addr.split()
            gus = [gu for gu in tmp if gu[-1] == '구' and not gu.endswith('입구')]
            if not gus:  # 주소에 구가 없으면 좌표로 역지오코딩해서 구를 찾는다
                for result in gmaps.reverse_geocode((lat, lng), language='ko'):
                    gus = [gu for gu in result.get("formatted_address", "").split() if gu[-1] == '구' and not gu.endswith('입구')]
                    if gus:
                        break
            if not gus:
                raise ValueError(f"자치구를 찾을 수 없습니다: {addr}")
            tmp_gu = gus[0]
            gu_names.append(tmp_gu)
        print(f"🔥💧자치구 리스트 2: {gu_names}")
        crime['자치구'] = gu_names
        crime['주소'] = station_addrs
        crime['위도'] = station_lats
        crime['경도'] = station_lngs
        return crime

    def save_police_station(self) -> pd.DataFrame:
        """Geocode every Seoul police station and save the result to police_station.csv."""
        stations = self.extract_police_station(pd.DataFrame({'관서명': SEOUL_POLICE_STATIONS}))
        stations.to_csv(POLICE_STATION_FILE, index=False, encoding="utf-8-sig")
        print(f"🔥💧저장 완료: {POLICE_STATION_FILE}")
        return stations
