"use client";

import { useState, type FormEvent } from "react";
import { RotateCcw, Send, SlidersHorizontal } from "lucide-react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { STRATEGIES, type AllocationResult, type StrategyName } from "./AllocationSimulator";

const DEFAULTS = { year: 2027, totalCctv: 1000, minimum: 10, maximum: 150, strategy: "arrest_rate" as StrategyName };
const SLIDER_COLOR = "[&_[data-slot=slider-range]]:bg-emerald-700 [&_[data-slot=slider-thumb]]:border-emerald-700 [&_[data-slot=slider-track]]:bg-emerald-700/20";
const number = new Intl.NumberFormat("ko-KR");

function SettingSlider({ id, label, value, min, max, step, onChange }: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="grid gap-3">
      <div className="flex justify-between text-sm">
        <Label htmlFor={id}>{label}</Label>
        <span className="font-semibold tabular-nums">{number.format(value)}</span>
      </div>
      <Slider id={id} aria-label={label} value={[value]} min={min} max={max} step={step} onValueChange={([next]) => onChange(next)} className={SLIDER_COLOR} />
    </div>
  );
}

function AllocationTable({ result }: { result: AllocationResult }) {
  const change = result.expected_arrest_rate - result.current_arrest_rate;
  return (
    <div className="mt-4 border-t pt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm">
          <b>{result.year}년 · {STRATEGIES[result.strategy]}</b> · 신규 {number.format(result.total_cctv)}대
        </p>
        <p className="text-sm">
          서울 전체 예상 검거율 <b className="tabular-nums">{result.current_arrest_rate.toFixed(2)}%</b> →{" "}
          <b className="tabular-nums text-emerald-700 dark:text-emerald-400">{result.expected_arrest_rate.toFixed(2)}%</b>
          <span className="ml-1 tabular-nums text-muted-foreground">(+{change.toFixed(2)}%p)</span>
        </p>
      </div>
      <div className="mt-3 max-h-80 overflow-auto rounded-xl border">
        <table className="w-full text-sm">
          <caption className="sr-only">자치구별 최적 배분 수량과 예상 검거율</caption>
          <thead className="sticky top-0 bg-muted text-left">
            <tr>
              <th className="px-3 py-2">자치구</th>
              <th className="px-3 py-2 text-right">기존 CCTV</th>
              <th className="px-3 py-2 text-right">배분</th>
              <th className="px-3 py-2 text-right">현재 검거율</th>
              <th className="px-3 py-2 text-right">예상 검거율</th>
            </tr>
          </thead>
          <tbody>
            {result.allocations.map((row) => (
              <tr key={row.gu} className="border-t">
                <td className="px-3 py-2">{row.gu}</td>
                <td className="px-3 py-2 text-right tabular-nums">{number.format(row.cctv_count)}</td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums">{number.format(row.allocated)}대</td>
                <td className="px-3 py-2 text-right tabular-nums">{row.current_arrest_rate.toFixed(2)}%</td>
                <td className="px-3 py-2 text-right tabular-nums">{row.expected_arrest_rate.toFixed(2)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {result.checks.join(" · ")}
        <br />
        예상 검거율은 가정에 따른 값입니다: 기존 CCTV를 2배로 늘리면 그 구의 미검거 사건 약 21%가 추가로 검거되고, 1대씩 늘릴수록 효과가 줄어든다고 봅니다.
      </p>
    </div>
  );
}

export function SimulationSettings({ onResult }: { onResult: (result: AllocationResult) => void }) {
  const [year, setYear] = useState(DEFAULTS.year);
  const [totalCctv, setTotalCctv] = useState(DEFAULTS.totalCctv);
  const [minimum, setMinimum] = useState(DEFAULTS.minimum);
  const [maximum, setMaximum] = useState(DEFAULTS.maximum);
  const [strategy, setStrategy] = useState<StrategyName>(DEFAULTS.strategy);
  const [error, setError] = useState("");
  const [result, setResult] = useState<AllocationResult | null>(null);
  const [pending, setPending] = useState(false);

  function reset() {
    setYear(DEFAULTS.year);
    setTotalCctv(DEFAULTS.totalCctv);
    setMinimum(DEFAULTS.minimum);
    setMaximum(DEFAULTS.maximum);
    setStrategy(DEFAULTS.strategy);
    setError("");
    setResult(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      const result = await api<AllocationResult>("/seoul/allocation", {
        year,
        total_cctv: totalCctv,
        minimum_per_district: minimum,
        maximum_per_district: maximum,
        strategy,
      });
      onResult(result);
      setResult(result);
    } catch (error) {
      setError(error instanceof Error ? error.message : "배분 결과를 받지 못했습니다.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-5 rounded-2xl border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-semibold">
          <SlidersHorizontal className="size-4" aria-hidden="true" /> 시뮬레이션 설정
        </h3>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={reset} disabled={pending}>
            <RotateCcw aria-hidden="true" /> 초기화
          </Button>
          <Button type="submit" disabled={pending} className="bg-emerald-700 text-white hover:bg-emerald-800">
            <Send aria-hidden="true" /> {pending ? "계산 중…" : "전송"}
          </Button>
        </div>
      </div>

      <div className="mt-5 grid items-end gap-6 sm:grid-cols-2 lg:grid-cols-[6rem_1fr_1fr_1fr_11rem]">
        <div className="grid gap-2">
          <Label htmlFor="allocation-year">배분 연도</Label>
          <Input
            id="allocation-year"
            type="number"
            min={2000}
            max={2100}
            value={year}
            onChange={(event) => setYear(Number(event.target.value))}
          />
        </div>
        <SettingSlider id="total-cctv-target" label="신규 설치 목표(대)" value={totalCctv} min={100} max={3000} step={50} onChange={setTotalCctv} />
        <SettingSlider id="district-minimum" label="자치구별 최소(대)" value={minimum} min={0} max={100} step={5} onChange={setMinimum} />
        <SettingSlider id="district-maximum" label="자치구별 최대(대)" value={maximum} min={10} max={300} step={10} onChange={setMaximum} />
        <div className="grid gap-2">
          <Label htmlFor="allocation-strategy">배분 전략</Label>
          <Select value={strategy} onValueChange={(value) => setStrategy(value as StrategyName)}>
            <SelectTrigger id="allocation-strategy">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(STRATEGIES).map(([value, label]) => (
                <SelectItem key={value} value={value}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div aria-live="polite" className="mt-4">
        <p className="text-xs text-muted-foreground">서울 25개 구 · 전송하면 배분 결과가 아래 지도에 새 지표로 표시됩니다.</p>
        {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
        {result && <AllocationTable result={result} />}
      </div>
    </form>
  );
}
