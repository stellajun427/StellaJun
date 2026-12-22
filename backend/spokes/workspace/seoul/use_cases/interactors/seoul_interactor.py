import json
from pathlib import Path

import folium
import pandas as pd

from ...domain.builder.allocation_builder import AllocationBuilder
from ...domain.entities.allocation_request import AllocationParams
from ...domain.entities.seoul_model import SeoulModel
from ..dtos.allocation_dto import AllocationResult
from ..dtos.seoul_dto import CorrelationData, CrimeTypeData, District, MapData, PoliceStation
from ..ports.seoul_use_case import SeoulUseCase
from .allocation_interactor import AllocationInteractor
from .analysis_interactor import AnalysisInteractor

DATA_DIR = Path(__file__).resolve().parents[2] / "data"
CCTV_FILE = DATA_DIR / "cctv_2025.csv"
CRIME_FILE = DATA_DIR / "crime_2021.csv"
POPULATION_FILE = DATA_DIR / "population_2025.csv"
POLICE_STATION_FILE = DATA_DIR / "police_station.csv"
OUTPUT_FILE = DATA_DIR / "seoul_merged.csv"
GEO_FILE = DATA_DIR / "geo_data" / "seoul.json"
MAP_FILE = DATA_DIR / "seoul_map.html"
MAP_LAYERS = {
    "occurrence_count": "범죄 건수 (2021)",
    "crime_per_10000": "인구 1만 명당 범죄 (2021 범죄 ÷ 2025 인구)",
    "arrest_count": "검거 건수 (2021)",
    "cctv_count": "CCTV (2025)",
    "population": "인구 (2025)",
}
MAP_UNITS = {
    "occurrence_count": "건",
    "crime_per_10000": "건",
    "arrest_count": "건",
    "cctv_count": "대",
    "population": "명",
}
MAP_TOOLTIP = {"name": "자치구", **MAP_LAYERS}
CRIME_SOURCE_FILE = DATA_DIR / "crime.csv"
CRIME_YEAR = 2021
CORRELATION_LABELS = {
    "cctv_per_1000": "인구 1천 명당 CCTV",
    "crime_per_10000": "인구 1만 명당 범죄",
    "population": "인구",
    "occurrence_count": "범죄 건수",
    "cctv_count": "CCTV 수",
    "arrest_rate": "검거율(%)",
}
CORRELATION_PAIRS = [
    ("cctv_per_1000", "crime_per_10000"),
    ("population", "occurrence_count"),
    ("cctv_count", "arrest_rate"),
]
QUANTILE_COLORS = ["#fee5d9", "#fcae91", "#fb6a4a", "#de2d26", "#a50f15"]
MAP_LEGEND = """
<div style="position: fixed; bottom: 24px; left: 12px; z-index: 1000; padding: 8px 10px;
            background: rgba(255,255,255,.92); border-radius: 6px; font: 11px sans-serif;
            box-shadow: 0 1px 4px rgba(0,0,0,.3);">
  <b>선택한 지표 (5분위)</b>
  <div style="display: flex; align-items: center; gap: 4px; margin-top: 6px;">
    낮음{swatches}높음
  </div>
  <div style="margin-top: 4px; color: #555;">구를 가리키면 실제 값이 보입니다.</div>
</div>
""".format(swatches="".join(
    f'<span style="display:inline-block;width:22px;height:12px;background:{color}"></span>'
    for color in QUANTILE_COLORS
))


class SeoulInteractor(SeoulUseCase):
    """Facade: one entry point for district data, the map and the CCTV allocation simulation."""

    def simulate_allocation(self, params: AllocationParams) -> AllocationResult:
        """Turn the screen's values into an AllocationRequest with the builder, then allocate."""
        request = AllocationBuilder().set_params(params).build()
        demands = AnalysisInteractor().get_demands(self._district_rows(), request.weights)
        return AllocationInteractor().allocate(request, demands)

    def merge_by_gu(self) -> pd.DataFrame:
        """Merge CCTV, crime, population and police station counts into one row per district."""
        cctv = pd.read_csv(CCTV_FILE)
        crime = pd.read_csv(CRIME_FILE)
        population = pd.read_csv(POPULATION_FILE).drop(columns=["male_population", "female_population"])
        police_station_count = (
            pd.read_csv(POLICE_STATION_FILE)
            .groupby("자치구").size()
            .rename("police_station_count")
            .rename_axis("gu")
            .reset_index()
        )

        merged = cctv
        for frame in (crime, population, police_station_count):
            merged = merged.merge(frame, on="gu", how="outer", validate="one_to_one", indicator=True)
            missing = merged.loc[merged["_merge"] != "both", "gu"].tolist()
            if missing:
                raise ValueError(f"한쪽 데이터에만 있는 구가 있습니다: {missing}")
            merged = merged.drop(columns="_merge")
        return merged.sort_values("gu").reset_index(drop=True)

    def save_merged(self) -> pd.DataFrame:
        """Save the merged district data to seoul_merged.csv."""
        merged = self.merge_by_gu()
        merged.to_csv(OUTPUT_FILE, index=False, encoding="utf-8-sig")
        return merged

    def draw_map(self, column: str = "occurrence_count") -> folium.Map:
        """Draw the Seoul district map: one switchable red 5-quantile layer per indicator,
        police station markers and a legend, then save it as HTML. `column` is the layer shown first."""
        districts = pd.DataFrame(self._district_rows())
        geo = json.loads(GEO_FILE.read_text(encoding="utf-8"))
        rows = districts.set_index("gu").to_dict("index")
        geo_gus = {feature["properties"]["name"] for feature in geo["features"]}
        if geo_gus != set(rows):
            raise ValueError(f"지도와 데이터의 구가 다릅니다: {sorted(geo_gus ^ set(rows))}")
        for feature in geo["features"]:
            feature["properties"].update(rows[feature["properties"]["name"]])

        seoul_map = folium.Map(location=[37.5502, 126.982], zoom_start=11, tiles=None)
        folium.TileLayer("Esri.WorldGrayCanvas", control=False).add_to(seoul_map)

        levels = self._quantile_levels(districts)
        for layer_column, label in MAP_LAYERS.items():
            colors = {gu: QUANTILE_COLORS[level] for gu, level in levels[layer_column].items()}
            layer = folium.FeatureGroup(name=label, overlay=False, show=layer_column == column)
            folium.GeoJson(
                geo,
                style_function=lambda feature, colors=colors: {
                    "fillColor": colors[feature["properties"]["name"]],
                    "fillOpacity": 0.8,
                    "color": "#ffffff",
                    "weight": 1,
                },
                highlight_function=lambda feature: {"weight": 3, "color": "#7f0000"},
                tooltip=folium.GeoJsonTooltip(
                    fields=list(MAP_TOOLTIP), aliases=list(MAP_TOOLTIP.values()), localize=True,
                ),
            ).add_to(layer)
            layer.add_to(seoul_map)

        stations = folium.FeatureGroup(name="경찰서 위치", overlay=True, show=True)
        for station in self._police_station_rows():
            folium.CircleMarker(
                location=[station["lat"], station["lng"]],
                radius=3,
                color="#4a0000",
                fill=True,
                fill_opacity=0.9,
                tooltip=f"{station['name']} ({station['gu']})",
            ).add_to(stations)
        stations.add_to(seoul_map)

        folium.LayerControl(collapsed=False).add_to(seoul_map)
        seoul_map.get_root().html.add_child(folium.Element(MAP_LEGEND))
        seoul_map.save(MAP_FILE)
        return seoul_map

    @staticmethod
    def _quantile_levels(districts: pd.DataFrame) -> dict[str, dict[str, int]]:
        """Split the 25 districts into 5 quantile levels (0 = lowest, 4 = highest) for each map layer."""
        return {
            column: {
                gu: int(level)
                for gu, level in zip(districts["gu"], pd.qcut(districts[column], 5, labels=False, duplicates="drop"))
            }
            for column in MAP_LAYERS
        }

    def get_map_data(self) -> MapData:
        """Return the district GeoJSON with indicator values and quantile levels, for the React map."""
        districts = pd.DataFrame(self._district_rows())
        levels = self._quantile_levels(districts)
        rows = districts.set_index("gu").to_dict("index")
        geo = json.loads(GEO_FILE.read_text(encoding="utf-8"))
        features = []
        for feature in geo["features"]:
            gu = feature["properties"]["name"]
            if gu not in rows:
                raise ValueError(f"지도에만 있는 구가 있습니다: {gu}")
            features.append({
                "type": "Feature",
                "geometry": feature["geometry"],
                "properties": {
                    "gu": gu,
                    "values": {column: rows[gu][column] for column in MAP_LAYERS},
                    "levels": {column: levels[column][gu] for column in MAP_LAYERS},
                },
            })
        return MapData(
            layers=[{"key": key, "label": label, "unit": MAP_UNITS[key]} for key, label in MAP_LAYERS.items()],
            colors=QUANTILE_COLORS,
            geojson={"type": "FeatureCollection", "features": features},
        )

    def get_correlation(self) -> CorrelationData:
        """Pearson r and the least-squares line for each indicator pair across the 25 districts."""
        districts = pd.DataFrame(self._district_rows())
        pairs = []
        for x_key, y_key in CORRELATION_PAIRS:
            x, y = districts[x_key], districts[y_key]
            slope = ((x - x.mean()) * (y - y.mean())).sum() / ((x - x.mean()) ** 2).sum()
            pairs.append({
                "x_key": x_key, "x_label": CORRELATION_LABELS[x_key],
                "y_key": y_key, "y_label": CORRELATION_LABELS[y_key],
                "r": round(float(x.corr(y)), 3),
                "slope": float(slope),
                "intercept": float(y.mean() - slope * x.mean()),
            })
        return CorrelationData(
            pairs=pairs,
            points=[
                {"gu": row["gu"], "values": {key: row[key] for key in CORRELATION_LABELS}}
                for row in districts.to_dict("records")
            ],
        )

    def get_crime_types(self) -> CrimeTypeData:
        """Arrest rate (%) per district and crime type for 2021, sorted by overall arrest rate."""
        frame = pd.read_csv(CRIME_SOURCE_FILE, skiprows=[1])
        frame = frame[frame["기준년"] == CRIME_YEAR]
        occurrences = frame.pivot_table(index="시군구", columns="범죄별", values="발생(건)", aggfunc="sum")
        arrests = frame.pivot_table(index="시군구", columns="범죄별", values="검거(건)", aggfunc="sum")
        rates = (arrests / occurrences.where(occurrences > 0) * 100).round(1)
        overall = (arrests.sum(axis=1) / occurrences.sum(axis=1) * 100).round(1).sort_values(ascending=False)
        return CrimeTypeData(
            year=CRIME_YEAR,
            crime_types=list(rates.columns),
            rows=[
                {
                    "gu": gu,
                    "clearance_rate": float(overall[gu]),
                    "rates": {crime: (None if pd.isna(rate) else float(rate)) for crime, rate in rates.loc[gu].items()},
                }
                for gu in overall.index
            ],
        )

    def get_districts(self) -> list[District]:
        """Return merged district rows with CCTV density, crime rate and arrest rate."""
        return [District(**row) for row in self._district_rows()]

    def get_police_stations(self) -> list[PoliceStation]:
        """Return the geocoded Seoul police stations."""
        return [PoliceStation(**row) for row in self._police_station_rows()]

    def _district_rows(self) -> list[dict]:
        """District rows as plain dicts, for pandas and the allocation analysis."""
        rows = [SeoulModel(**row) for row in pd.read_csv(OUTPUT_FILE).to_dict("records")]
        merged = pd.DataFrame([row.model_dump() for row in rows])
        merged["cctv_per_1000"] = (merged["cctv_count"] / merged["population"] * 1000).round(2)
        merged["crime_per_10000"] = (merged["occurrence_count"] / merged["population"] * 10000).round(2)
        merged["arrest_rate"] = (merged["arrest_count"] / merged["occurrence_count"] * 100).round(2)
        return merged.to_dict("records")

    def _police_station_rows(self) -> list[dict]:
        stations = pd.read_csv(POLICE_STATION_FILE)
        return stations[["관서명", "자치구", "위도", "경도"]].rename(columns={
            "관서명": "name", "자치구": "gu", "위도": "lat", "경도": "lng",
        }).to_dict("records")

    def render_map(self, column: str = "occurrence_count") -> str:
        """Return the red choropleth map as an HTML document."""
        return self.draw_map(column).get_root().render()
