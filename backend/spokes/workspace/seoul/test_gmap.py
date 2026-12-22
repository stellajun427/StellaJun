import pandas as pd
import pytest

from backend.spokes.workspace.seoul.use_cases.interactors.gmap_interactor import GMapInteractor, GoogleMapSingleton

ADDRESSES = {
    "서울중부경찰서": ("대한민국 서울특별시 중구 수표로 27", 37.563, 126.989),
    "서울강남경찰서": ("대한민국 서울특별시 강남구 테헤란로114길 11", 37.509, 127.067),
}


class FakeClient:
    def __init__(self):
        self.queries = []

    def geocode(self, name, language):
        self.queries.append((name, language))
        address, lat, lng = ADDRESSES[name]
        return [{"formatted_address": address, "geometry": {"location": {"lat": lat, "lng": lng}}}]


@pytest.fixture
def fake_client(monkeypatch):
    client = FakeClient()
    monkeypatch.setattr(GoogleMapSingleton, "_instance", client)
    return client


def test_singleton_returns_same_client(fake_client):
    assert GoogleMapSingleton() is GoogleMapSingleton() is fake_client


def test_singleton_requires_api_key(monkeypatch):
    monkeypatch.setattr(GoogleMapSingleton, "_instance", None)
    monkeypatch.delenv("GOOGLE_MAPS_API_KEY", raising=False)
    with pytest.raises(RuntimeError):
        GoogleMapSingleton()


def test_extract_police_station_adds_gu(fake_client):
    crime = pd.DataFrame({"관서명": ["중부서", "강남서"]})

    result = GMapInteractor().extract_police_station(crime)

    assert fake_client.queries == [("서울중부경찰서", "ko"), ("서울강남경찰서", "ko")]
    assert result["자치구"].tolist() == ["중구", "강남구"]

