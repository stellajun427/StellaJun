"use client";

import { type FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "./api";
import { type Persona, PersonaBubble } from "./PersonaBubble";

const SAJU_API_URL = process.env.NEXT_PUBLIC_SAJU_API_URL?.trim()
  || (process.env.NODE_ENV === "production" ? "https://saju.stellajun.com" : undefined);

const PILLARS = [
  { key: "year", label: "연주" },
  { key: "month", label: "월주" },
  { key: "day", label: "일주" },
  { key: "hour", label: "시주" },
] as const;

type SajuResult = {
  pillars: Record<(typeof PILLARS)[number]["key"], string>;
  element: string;
  interpretation: string;
};

export function SajuSection() {
  const [birthDate, setBirthDate] = useState("");
  const [birthTime, setBirthTime] = useState("");
  const [result, setResult] = useState<SajuResult | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [persona, setPersona] = useState<Persona | null>(null);

  useEffect(() => {
    // 페르소나는 관리자 페이지(/admin/saju)에서 정합니다. 불러오지 못하면 풀이만 보여 줍니다.
    api<Persona>("/agent/personas/saju").then(setPersona).catch(() => setPersona(null));
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setResult(null);
    setError("");
    try {
      setResult(await api<SajuResult>("/saju", { birth_date: birthDate, birth_time: birthTime }, SAJU_API_URL));
    } catch (error) {
      setError(error instanceof Error ? error.message : "사주를 불러오지 못했습니다.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-labelledby="saju-title" className="overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xs">
      <div className="flex flex-wrap items-center gap-6 border-b border-border bg-amber-100/60 p-6 sm:p-10 dark:bg-amber-950/25">
        <span aria-hidden="true" className="text-6xl leading-none">☯︎</span>
        <div>
          <h1 id="saju-title" className="text-3xl font-bold tracking-tight">사주풀이</h1>
          <p className="mt-2 text-sm text-muted-foreground">태어난 날짜와 시각으로 사주 네 기둥과 일간의 오행을 확인하세요.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-4 p-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="saju-date">생년월일 (양력)</Label>
          <Input id="saju-date" type="date" required disabled={pending} value={birthDate} onChange={(event) => setBirthDate(event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="saju-time">태어난 시각 (한국 시간)</Label>
          <Input id="saju-time" type="time" required disabled={pending} value={birthTime} onChange={(event) => setBirthTime(event.target.value)} />
        </div>
        <Button type="submit" disabled={pending} className="w-full sm:col-span-2 sm:w-fit">
          {pending ? "계산 중…" : "내 사주 보기"}
        </Button>
        {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
      </form>

      {result && (
        <div aria-live="polite" className="space-y-4 border-t border-border p-6">
          {persona && <PersonaBubble persona={persona} message={persona.greeting} />}
          <h2 className="text-lg font-bold">사주 네 기둥</h2>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PILLARS.map(({ key, label }) => (
              <div key={key} className="rounded-xl border border-border p-4 text-center">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="mt-2 text-2xl font-semibold">{result.pillars[key]}</dd>
              </div>
            ))}
          </dl>
          <div className="rounded-xl bg-muted p-4">
            <h3 className="font-semibold">일간의 오행 · {result.element}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{result.interpretation}</p>
          </div>
          {persona && <PersonaBubble persona={persona} message={persona.closing} />}
        </div>
      )}
    </section>
  );
}
