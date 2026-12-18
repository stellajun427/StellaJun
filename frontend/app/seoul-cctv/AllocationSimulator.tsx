"use client";

import { useState, type FormEvent } from "react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";

export const STRATEGIES = {
  equal: "균등 배분",
  proportional: "비례 배분",
  weighted: "가중치 배분",
  greedy: "탐욕 알고리즘",
  integer_programming: "정수계획법",
  genetic: "유전 알고리즘",
  arrest_rate: "검거율 극대화",
} as const;

export type StrategyName = keyof typeof STRATEGIES;

const WEIGHT_LABELS = {
  crime_rate: "범죄 발생률",
  cctv_shortage: "CCTV 부족도",
  population: "인구",
  arrest_gap: "검거율 보완 필요도",
} as const;

type WeightName = keyof typeof WEIGHT_LABELS;

export type AllocationResult = {
  year: number;
  strategy: StrategyName;
  total_cctv: number;
  current_arrest_rate: number;
  expected_arrest_rate: number;
  allocations: {
    gu: string;
    demand_score: number;
    allocated: number;
    level: number;
    cctv_count: number;
    current_arrest_rate: number;
    expected_arrest_rate: number;
  }[];
  checks: string[];
};

const number = new Intl.NumberFormat("ko-KR");

function Slider({ id, label, value, min, max, step, unit, onChange }: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <div className="flex justify-between text-sm">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="font-semibold tabular-nums">{number.format(value)}{unit}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2 w-full cursor-pointer accent-red-600"
      />
    </div>
  );
}

export function AllocationSimulator() {
  const [strategy, setStrategy] = useState<StrategyName>("integer_programming");
  const [totalCctv, setTotalCctv] = useState(1000);
  const [minimum, setMinimum] = useState(10);
  const [maximum, setMaximum] = useState(150);
  const [weights, setWeights] = useState<Record<WeightName, number>>({
    crime_rate: 40,
    cctv_shortage: 30,
    population: 20,
    arrest_gap: 10,
  });
  const [result, setResult] = useState<AllocationResult | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      const data = await api<AllocationResult>("/seoul/allocation", {
        year: 2027,
        total_cctv: totalCctv,
        minimum_per_district: minimum,
        maximum_per_district: maximum,
        strategy,
        weights: Object.fromEntries(Object.entries(weights).map(([key, value]) => [key, value / 100])),
      });
      setResult(data);
    } catch (error) {
      setResult(null);
      setError(error instanceof Error ? error.message : "배분 결과를 받지 못했습니다.");
    } finally {
      setPending(false);
    }
  }

  const weightTotal = Object.values(weights).reduce((sum, value) => sum + value, 0);
  const largest = Math.max(1, ...(result?.allocations.map((row) => row.allocated) ?? []));

  return (
    <div className="mt-5 grid gap-6 md:grid-cols-[18rem_minmax(0,1fr)]">
      <form onSubmit={submit} className="grid h-fit gap-5 rounded-2xl border bg-card p-5">
        <div>
          <label htmlFor="strategy" className="text-sm">배분 방식</label>
          <select
            id="strategy"
            value={strategy}
            onChange={(event) => setStrategy(event.target.value as StrategyName)}
            className="mt-2 w-full rounded-md border bg-background px-3 py-2 text-sm"
          >
            {Object.entries(STRATEGIES).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>

        <fieldset className="grid gap-4">
          <legend className="mb-2 text-sm font-semibold">배분 조건</legend>
          <Slider id="total-cctv" label="신규 설치 대수" value={totalCctv} min={100} max={3000} step={50} unit="대" onChange={setTotalCctv} />
          <Slider id="minimum" label="구별 최소" value={minimum} min={0} max={100} step={5} unit="대" onChange={setMinimum} />
          <Slider id="maximum" label="구별 최대" value={maximum} min={10} max={300} step={10} unit="대" onChange={setMaximum} />
        </fieldset>

        <fieldset className="grid gap-4">
          <legend className="mb-2 text-sm font-semibold">수요 점수 가중치</legend>
          {(Object.keys(WEIGHT_LABELS) as WeightName[]).map((key) => (
            <Slider
              key={key}
              id={`weight-${key}`}
              label={WEIGHT_LABELS[key]}
              value={weights[key]}
              min={0}
              max={100}
              step={5}
              unit="%"
              onChange={(value) => setWeights((current) => ({ ...current, [key]: value }))}
            />
          ))}
          <p className="text-xs text-muted-foreground">
            합계 {weightTotal}%. 합계가 100%가 아니어도 비율대로 계산합니다.
          </p>
        </fieldset>

        <Button type="submit" disabled={pending}>{pending ? "계산 중…" : "전송"}</Button>
      </form>

      <div aria-live="polite">
        {error && <p role="alert" className="rounded-xl border border-destructive p-4 text-sm text-destructive">{error}</p>}
        {!error && !result && (
          <p className="rounded-xl border p-4 text-sm text-muted-foreground">조건을 정하고 전송을 누르면 25개 구 배분 결과가 여기에 나옵니다.</p>
        )}
        {result && (
          <>
            <ul className="grid gap-1 text-sm">
              {result.checks.map((check) => <li key={check} className="text-green-600 dark:text-green-400">✓ {check}</li>)}
            </ul>
            <div className="mt-4 max-h-[36rem] overflow-auto rounded-xl border">
              <table className="w-full text-sm">
                <caption className="sr-only">{result.year}년 자치구별 신규 CCTV 배분 결과</caption>
                <thead className="sticky top-0 bg-muted text-left">
                  <tr>
                    <th className="px-3 py-2">자치구</th>
                    <th className="px-3 py-2 text-right">수요 점수</th>
                    <th className="px-3 py-2">배분 대수</th>
                  </tr>
                </thead>
                <tbody>
                  {result.allocations.map((row) => (
                    <tr key={row.gu} className="border-t">
                      <td className="px-3 py-2">{row.gu}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{row.demand_score.toFixed(3)}</td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <span className="h-2 rounded-full bg-red-600" style={{ width: `${(row.allocated / largest) * 70}%` }} />
                          <span className="tabular-nums">{number.format(row.allocated)}대</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
