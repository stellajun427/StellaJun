"use client";

import { useState } from "react";

export type CorrelationData = {
  pairs: { x_key: string; x_label: string; y_key: string; y_label: string; r: number; slope: number; intercept: number }[];
  points: { gu: string; values: Record<string, number> }[];
};

const WIDTH = 600;
const HEIGHT = 380;
const MARGIN = { top: 16, right: 16, bottom: 44, left: 56 };
const number = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 1 });

function strength(r: number) {
  const size = Math.abs(r);
  const label = size >= 0.7 ? "강한" : size >= 0.4 ? "중간" : size >= 0.2 ? "약한" : "거의 없는";
  return `${label} ${r >= 0 ? "양(+)의" : "음(−)의"} 상관관계`;
}

export function CorrelationChart({ data }: { data: CorrelationData }) {
  const [pairIndex, setPairIndex] = useState(0);
  const [hoverGu, setHoverGu] = useState("");
  const pair = data.pairs[pairIndex];
  if (!pair) return null;

  const xs = data.points.map((point) => point.values[pair.x_key]);
  const ys = data.points.map((point) => point.values[pair.y_key]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const padX = (maxX - minX) * 0.05 || 1;
  const padY = (maxY - minY) * 0.05 || 1;
  const sx = (x: number) => MARGIN.left + ((x - minX + padX) / (maxX - minX + padX * 2)) * (WIDTH - MARGIN.left - MARGIN.right);
  const sy = (y: number) => HEIGHT - MARGIN.bottom - ((y - minY + padY) / (maxY - minY + padY * 2)) * (HEIGHT - MARGIN.top - MARGIN.bottom);
  const ticks = (low: number, high: number) => [0, 0.25, 0.5, 0.75, 1].map((step) => low + (high - low) * step);
  const hovered = data.points.find((point) => point.gu === hoverGu);

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_16rem]">
      <div className="rounded-2xl border bg-card p-4">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="block w-full" role="img" aria-label={`${pair.x_label}와 ${pair.y_label} 산점도, 상관계수 ${pair.r}`}>
          {ticks(minX, maxX).map((tick) => (
            <g key={`x${tick}`}>
              <line x1={sx(tick)} x2={sx(tick)} y1={MARGIN.top} y2={HEIGHT - MARGIN.bottom} className="stroke-border" />
              <text x={sx(tick)} y={HEIGHT - MARGIN.bottom + 16} textAnchor="middle" className="fill-muted-foreground text-[10px]">{number.format(tick)}</text>
            </g>
          ))}
          {ticks(minY, maxY).map((tick) => (
            <g key={`y${tick}`}>
              <line x1={MARGIN.left} x2={WIDTH - MARGIN.right} y1={sy(tick)} y2={sy(tick)} className="stroke-border" />
              <text x={MARGIN.left - 6} y={sy(tick) + 3} textAnchor="end" className="fill-muted-foreground text-[10px]">{number.format(tick)}</text>
            </g>
          ))}
          <text x={(WIDTH + MARGIN.left) / 2} y={HEIGHT - 6} textAnchor="middle" className="fill-foreground text-xs">{pair.x_label}</text>
          <text transform={`translate(14 ${(HEIGHT - MARGIN.bottom) / 2}) rotate(-90)`} textAnchor="middle" className="fill-foreground text-xs">{pair.y_label}</text>
          <line
            x1={sx(minX)} y1={sy(pair.slope * minX + pair.intercept)}
            x2={sx(maxX)} y2={sy(pair.slope * maxX + pair.intercept)}
            stroke="#de2d26" strokeWidth={2} strokeDasharray="6 4"
          />
          {data.points.map((point) => (
            <circle
              key={point.gu}
              cx={sx(point.values[pair.x_key])}
              cy={sy(point.values[pair.y_key])}
              r={point.gu === hoverGu ? 7 : 5}
              fill="#a50f15"
              fillOpacity={0.75}
              stroke="#fff"
              className="cursor-pointer"
              tabIndex={0}
              aria-label={point.gu}
              onMouseEnter={() => setHoverGu(point.gu)}
              onFocus={() => setHoverGu(point.gu)}
            />
          ))}
        </svg>
      </div>

      <aside className="rounded-2xl border bg-card p-4 text-sm">
        <p className="font-semibold">비교할 지표</p>
        <div className="mt-2 grid gap-1">
          {data.pairs.map((item, index) => (
            <button
              key={`${item.x_key}-${item.y_key}`}
              type="button"
              aria-pressed={index === pairIndex}
              onClick={() => setPairIndex(index)}
              className={`cursor-pointer rounded-lg px-2 py-2 text-left hover:bg-muted ${index === pairIndex ? "bg-muted font-semibold" : "text-muted-foreground"}`}
            >
              {item.x_label} × {item.y_label}
            </button>
          ))}
        </div>
        <p className="mt-4 text-2xl font-bold tabular-nums">r = {pair.r.toFixed(2)}</p>
        <p className="text-muted-foreground">{strength(pair.r)}</p>
        <p className="mt-4 min-h-10" aria-live="polite">
          {hovered
            ? <><b>{hovered.gu}</b><br />{pair.x_label} {number.format(hovered.values[pair.x_key])} · {pair.y_label} {number.format(hovered.values[pair.y_key])}</>
            : <span className="text-muted-foreground">점을 가리키면 자치구 값이 보입니다.</span>}
        </p>
        <p className="mt-4 text-xs text-muted-foreground">
          점 하나가 자치구 하나, 점선은 회귀선입니다. 상관관계가 있어도 인과관계라고 단정할 수 없습니다.
        </p>
      </aside>
    </div>
  );
}
