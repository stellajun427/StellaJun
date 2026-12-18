"use client";

import { useEffect, useState } from "react";
import { api } from "@/api";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AllocationResult } from "./AllocationSimulator";
import { CorrelationChart, type CorrelationData } from "./CorrelationChart";
import { CrimeHeatmap, type CrimeTypeData } from "./CrimeHeatmap";
import { SeoulMap, type MapData, type PoliceStation } from "./SeoulMap";
import { SimulationSettings } from "./SimulationSettings";

type District = {
  gu: string;
  cctv_count: number;
  occurrence_count: number;
  arrest_count: number;
  household_count: number;
  population: number;
  police_station_count: number;
  cctv_per_1000: number;
  crime_per_10000: number;
  arrest_rate: number;
};

type SeoulData = {
  districts: District[];
  stations: PoliceStation[];
  mapData: MapData;
  correlation: CorrelationData;
  crimeTypes: CrimeTypeData;
};


const number = new Intl.NumberFormat("ko-KR");

function SectionTitle({ index, title }: { index: string; title: string }) {
  return (
    <h2 className="flex items-baseline gap-3 text-xl font-bold">
      <span className="text-sm text-red-500">{index}</span>
      {title}
    </h2>
  );
}

export function SeoulCctvData({ activeId }: { activeId: string }) {
  const [data, setData] = useState<SeoulData | null>(null);
  const [error, setError] = useState("");
  const [allocation, setAllocation] = useState<AllocationResult | null>(null);
  const [allocationRun, setAllocationRun] = useState(0);

  useEffect(() => {
    async function load() {
      try {
        const [districts, stations, mapData, correlation, crimeTypes] = await Promise.all([
          api<District[]>("/seoul/districts"),
          api<PoliceStation[]>("/seoul/police-stations"),
          api<MapData>("/seoul/map-data"),
          api<CorrelationData>("/seoul/correlation"),
          api<CrimeTypeData>("/seoul/crime-types"),
        ]);
        setData({ districts, stations, mapData, correlation, crimeTypes });
      } catch (error) {
        setError(error instanceof Error ? error.message : "서울시 데이터를 불러오지 못했습니다.");
      }
    }
    void load();
  }, []);

  if (!["geocoding", "district-indicators", "folium-map"].includes(activeId)) return null;
  if (error) {
    return <p role="alert" className="mt-12 rounded-xl border border-destructive p-4 text-sm text-destructive">{error}</p>;
  }
  if (!data) {
    return <p className="mt-12 text-sm text-muted-foreground">서울시 데이터를 불러오는 중…</p>;
  }

  const districts = [...data.districts].sort((a, b) => b.crime_per_10000 - a.crime_per_10000);
  const totals = data.districts.reduce(
    (sum, row) => ({
      cctv: sum.cctv + row.cctv_count,
      occurrence: sum.occurrence + row.occurrence_count,
      arrest: sum.arrest + row.arrest_count,
      population: sum.population + row.population,
    }),
    { cctv: 0, occurrence: 0, arrest: 0, population: 0 },
  );

  return (
    <>
      {activeId === "geocoding" && (
      <section className="mt-10">
        <SectionTitle index="03" title="경찰서 위치 조회 (Geocoding)" />
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Google Geocoding API로 서울 경찰서 {data.stations.length}곳의 좌표를 조회하고, 주소에서 자치구를 뽑아 구별 경찰서 수로 집계했습니다.
        </p>
        <div className="mt-5 max-h-80 overflow-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-muted text-left">
              <tr>
                <th className="px-3 py-2">경찰서</th>
                <th className="px-3 py-2">자치구</th>
                <th className="px-3 py-2 text-right">위도</th>
                <th className="px-3 py-2 text-right">경도</th>
              </tr>
            </thead>
            <tbody>
              {data.stations.map((station) => (
                <tr key={station.name} className="border-t">
                  <td className="px-3 py-2">{station.name}</td>
                  <td className="px-3 py-2">{station.gu}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{station.lat.toFixed(5)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{station.lng.toFixed(5)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      )}

      {activeId === "district-indicators" && (
      <section className="mt-10">
        <SectionTitle index="04" title="자치구별 지표" />
        <dl className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ["자치구", `${data.districts.length}개`],
            ["CCTV 합계", `${number.format(totals.cctv)}대`],
            ["범죄 발생 합계", `${number.format(totals.occurrence)}건`],
            ["전체 검거율", `${(totals.arrest / totals.occurrence * 100).toFixed(1)}%`],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl bg-card p-4">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="mt-1 text-xl font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        <ul className="mt-5 grid gap-3 text-sm md:grid-cols-3">
          <li className="rounded-xl border p-4"><b>CCTV 밀도</b><br />CCTV 대수 ÷ 인구 × 1,000</li>
          <li className="rounded-xl border p-4"><b>범죄 발생률</b><br />발생 건수 ÷ 인구 × 10,000</li>
          <li className="rounded-xl border p-4"><b>검거율</b><br />검거 건수 ÷ 발생 건수 × 100</li>
        </ul>
        <div className="mt-5 max-h-[28rem] overflow-auto rounded-xl border">
          <table className="w-full text-sm">
            <caption className="sr-only">범죄 발생률이 높은 순서로 정렬한 자치구별 지표</caption>
            <thead className="sticky top-0 bg-muted text-left">
              <tr>
                <th className="px-3 py-2">자치구</th>
                <th className="px-3 py-2 text-right">인구</th>
                <th className="px-3 py-2 text-right">CCTV</th>
                <th className="px-3 py-2 text-right">발생</th>
                <th className="px-3 py-2 text-right">1천 명당 CCTV</th>
                <th className="px-3 py-2 text-right">1만 명당 발생</th>
                <th className="px-3 py-2 text-right">검거율</th>
              </tr>
            </thead>
            <tbody>
              {districts.map((row) => (
                <tr key={row.gu} className="border-t">
                  <td className="px-3 py-2">{row.gu}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{number.format(row.population)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{number.format(row.cctv_count)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{number.format(row.occurrence_count)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{row.cctv_per_1000.toFixed(2)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{row.crime_per_10000.toFixed(2)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{row.arrest_rate.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      )}

      {activeId === "folium-map" && (
      <section className="mt-10">
        <SectionTitle index="05" title="Folium 지도 시각화" />
        <SimulationSettings
          onResult={(result) => {
            setAllocation(result);
            setAllocationRun((run) => run + 1);
          }}
        />
        <Tabs defaultValue="map" className="mt-8">
          <TabsList>
            <TabsTrigger value="map">자치구 지도</TabsTrigger>
            <TabsTrigger value="correlation">범죄 상관관계</TabsTrigger>
            <TabsTrigger value="heatmap">유형별 히트맵</TabsTrigger>
          </TabsList>
          <TabsContent value="map">
            <SeoulMap key={allocationRun} mapData={data.mapData} stations={data.stations} allocation={allocation} />
            <p className="mt-3 text-sm text-muted-foreground">
              서울시 25개 자치구별 지표입니다. 범죄·검거는 2021년, CCTV·인구는 2025년 기준이며, 색은 25개 구를 5단계(5분위)로 나눈 것입니다.
            </p>
          </TabsContent>
          <TabsContent value="correlation">
            <CorrelationChart data={data.correlation} />
          </TabsContent>
          <TabsContent value="heatmap">
            <CrimeHeatmap data={data.crimeTypes} />
          </TabsContent>
        </Tabs>
      </section>
      )}
    </>
  );
}
