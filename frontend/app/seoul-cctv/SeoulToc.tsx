"use client";

import { useState } from "react";
import { List, X } from "lucide-react";

export const TOC_GROUPS = [
  {
    title: "데이터 준비",
    items: [
      { id: "data-collection", index: "01", label: "데이터 수집" },
      { id: "data-merge", index: "02", label: "데이터 병합" },
      { id: "geocoding", index: "03", label: "경찰서 위치 조회 (Geocoding)" },
    ],
  },
  {
    title: "분석 및 시각화",
    items: [
      { id: "district-indicators", index: "04", label: "자치구별 지표" },
      { id: "folium-map", index: "05", label: "Folium 지도 시각화" },
    ],
  },
  {
    title: "최적화",
    items: [
      { id: "allocation", index: "06", label: "CCTV 배분 시뮬레이션" },
    ],
  },
] as const;

export const TOC_IDS = TOC_GROUPS.flatMap((group) => group.items.map((item) => item.id));

export function SeoulToc({ activeId }: { activeId: string }) {
  const [open, setOpen] = useState(false);

  return (
    <nav aria-label="목차" className="sticky top-2 z-20 mt-8">
      <div className="flex justify-end">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="seoul-toc"
          onClick={() => setOpen((value) => !value)}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-card px-4 py-2 text-sm font-semibold shadow"
        >
          {open ? <X className="size-4" aria-hidden="true" /> : <List className="size-4" aria-hidden="true" />}
          {open ? "목차 닫기" : "목차 열기"}
        </button>
      </div>
      {open && (
        <div id="seoul-toc" className="absolute inset-x-0 top-full mt-2 grid gap-4 rounded-2xl border bg-background/95 p-4 shadow-lg backdrop-blur md:grid-cols-3">
          {TOC_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="px-2 text-sm font-semibold">{group.title}</p>
              <ul className="mt-2 grid gap-1">
                {group.items.map((item) => {
                  const active = item.id === activeId;
                  return (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        onClick={() => {
                          setOpen(false);
                          window.scrollTo({ top: 0 });
                        }}
                        aria-current={active ? "page" : undefined}
                        className={`flex gap-3 rounded-xl px-2 py-2 text-sm transition-colors hover:bg-muted ${active ? "bg-muted font-semibold text-foreground" : "text-muted-foreground"}`}
                      >
                        <span className="tabular-nums">{item.index}</span>
                        {item.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </nav>
  );
}
