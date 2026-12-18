"use client";

import { useState } from "react";

type Position = number[];
type Geometry =
  | { type: "Polygon"; coordinates: Position[][] }
  | { type: "MultiPolygon"; coordinates: Position[][][] };
type FeatureCollection<G, P> = {
  type: "FeatureCollection";
  features: { type: "Feature"; geometry: G; properties: P }[];
};

type DistrictProperties = {
  gu: string;
  values: Record<string, number>;
  levels: Record<string, number>;
};

export type MapData = {
  layers: { key: string; label: string; unit: string }[];
  colors: string[];
  geojson: FeatureCollection<Geometry, DistrictProperties>;
};

export type PoliceStation = {
  name: string;
  gu: string;
  lat: number;
  lng: number;
};

const WIDTH = 600;
const PADDING = 12;
const number = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 1 });

function polygonsOf(geometry: Geometry): Position[][][] {
  return geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
}

/** Fit Seoul into a fixed SVG box. Longitude is scaled by cos(latitude) so the shape is not stretched. */
function createProjection(collection: FeatureCollection<Geometry, DistrictProperties>) {
  const points = collection.features.flatMap((feature) => polygonsOf(feature.geometry).flat(2));
  const lngs = points.map(([lng]) => lng);
  const lats = points.map(([, lat]) => lat);
  const [minLng, maxLng, minLat, maxLat] = [Math.min(...lngs), Math.max(...lngs), Math.min(...lats), Math.max(...lats)];
  const lngScale = Math.cos(((minLat + maxLat) / 2) * Math.PI / 180);
  const scale = (WIDTH - PADDING * 2) / ((maxLng - minLng) * lngScale);
  const height = (maxLat - minLat) * scale + PADDING * 2;
  const project = (lng: number, lat: number): [number, number] => [
    PADDING + (lng - minLng) * lngScale * scale,
    PADDING + (maxLat - lat) * scale,
  ];
  return { project, height };
}

export type MapAllocation = {
  year: number;
  allocations: { gu: string; allocated: number; level: number }[];
};

const ALLOCATION_KEY = "allocation";

export function SeoulMap({ mapData, stations, allocation }: {
  mapData: MapData;
  stations: PoliceStation[];
  allocation?: MapAllocation | null;
}) {
  const layers = allocation
    ? [{ key: ALLOCATION_KEY, label: `${allocation.year} 배분`, unit: "대" }, ...mapData.layers]
    : mapData.layers;
  const [layerKey, setLayerKey] = useState(layers[0]?.key ?? "");
  const [selectedGu, setSelectedGu] = useState("");
  const features = mapData.geojson.features;
  const allocated = new Map(allocation?.allocations.map((row) => [row.gu, row]) ?? []);

  const valueOf = (properties: DistrictProperties, key: string) =>
    key === ALLOCATION_KEY ? allocated.get(properties.gu)?.allocated ?? 0 : properties.values[key];
  const levelOf = (properties: DistrictProperties, key: string) =>
    key === ALLOCATION_KEY ? allocated.get(properties.gu)?.level ?? 0 : properties.levels[key] ?? 0;

  const { project, height } = createProjection(mapData.geojson);
  const paths = features.map((feature) => ({
    gu: feature.properties.gu,
    level: levelOf(feature.properties, layerKey),
    d: polygonsOf(feature.geometry)
      .flatMap((polygon) => polygon.map((ring) => `M${ring.map(([lng, lat]) => project(lng, lat).join(",")).join("L")}Z`))
      .join(""),
  }));
  const selected = features.find((feature) => feature.properties.gu === selectedGu);
  const selectedPath = paths.find((path) => path.gu === selectedGu);
  const maxValues = Object.fromEntries(
    layers.map(({ key }) => [key, Math.max(...features.map((feature) => valueOf(feature.properties, key)))]),
  );

  return (
    <div className="mt-4">
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="rounded-2xl border bg-card p-4">
          <svg viewBox={`0 0 ${WIDTH} ${height}`} className="mx-auto block w-full max-w-[600px]" role="group" aria-label="서울시 자치구 지도">
            {paths.map((path) => (
              <path
                key={path.gu}
                d={path.d}
                fill={mapData.colors[path.level]}
                className="cursor-pointer stroke-background outline-none"
                strokeWidth={1}
                tabIndex={0}
                aria-label={path.gu}
                onMouseEnter={() => setSelectedGu(path.gu)}
                onFocus={() => setSelectedGu(path.gu)}
                onClick={() => setSelectedGu(path.gu)}
              />
            ))}
            {selectedPath && (
              <path d={selectedPath.d} fill="none" className="pointer-events-none stroke-foreground" strokeWidth={2.5} />
            )}
            {stations.map((station) => {
              const [x, y] = project(station.lng, station.lat);
              return (
                <circle key={station.name} cx={x} cy={y} r={4} fill="#111" stroke="#fff" strokeWidth={1.5} className="pointer-events-none">
                  <title>{station.name}</title>
                </circle>
              );
            })}
          </svg>
        </div>

        <aside className="rounded-2xl border bg-card p-4" aria-live="polite">
          {selected
            ? <h3 className="font-semibold">{selected.properties.gu}</h3>
            : <p className="text-sm text-muted-foreground">지도에서 구를 가리키세요.</p>}
          <ul className="mt-4 grid gap-4">
            {layers.map(({ key, label, unit }) => {
              const value = selected ? valueOf(selected.properties, key) : 0;
              const active = key === layerKey;
              return (
                <li key={key}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => setLayerKey(key)}
                    className="block w-full cursor-pointer text-left text-sm"
                  >
                    <span className={`flex justify-between gap-2 ${active ? "font-bold" : ""}`}>
                      <span>{label}</span>
                      <span className="shrink-0 tabular-nums">{selected ? `${number.format(value)}${unit}` : "—"}</span>
                    </span>
                    <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-muted">
                      <span
                        className={`block h-full rounded-full ${active ? "bg-red-600" : "bg-slate-500"}`}
                        style={{ width: `${maxValues[key] ? (value / maxValues[key]) * 100 : 0}%` }}
                      />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-5 text-xs text-muted-foreground">
            항목을 누르면 지도 색칠 기준이 바뀝니다. 막대 길이는 25개 구 중 최댓값 대비 비율입니다.
          </p>
        </aside>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          낮음
          {mapData.colors.map((color) => (
            <span key={color} className="inline-block h-3 w-5" style={{ background: color }} />
          ))}
          높음 <span className="ml-2">(5분위)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-full border border-white bg-neutral-900" /> 경찰서 위치
        </div>
      </div>
    </div>
  );
}
