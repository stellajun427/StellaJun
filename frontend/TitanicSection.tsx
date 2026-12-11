"use client";

import Image from "next/image";
import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "./api";
import { titanicDataPages } from "./app/titanic/data/routes";
import titanicIcon from "./assets/titanic-icon.png";

const PIPELINE_STEPS = [
  "1. 데이터 탐색",
  "2. 전처리",
  "3. 모델 학습",
  "4. 생존 예측",
] as const;

const MODEL_SCORES = [
  { name: "Logistic Regression", accuracy: 79 },
  { name: "Decision Tree", accuracy: 77 },
  { name: "Random Forest", accuracy: 82 },
  { name: "KNN", accuracy: 75 },
] as const;

type SummaryStat = { label: string; value: number };

export function TitanicSection() {
  const [gender, setGender] = useState("여성");
  const [age, setAge] = useState("25");
  const [cabinClass, setCabinClass] = useState("1등석");
  const [prediction, setPrediction] = useState<boolean | null>(null);
  const [predicting, setPredicting] = useState(false);
  const [predictionError, setPredictionError] = useState("");

  const [summaryStats, setSummaryStats] = useState<SummaryStat[]>([]);
  const [summaryStatus, setSummaryStatus] = useState<"loading" | "loaded" | "error">("loading");

  useEffect(() => {
    let active = true;

    api<{ summary_stats: SummaryStat[] }>("/titanic")
      .then(({ summary_stats }) => {
        if (!Array.isArray(summary_stats) || summary_stats.some((stat) =>
          typeof stat?.label !== "string" || typeof stat.value !== "number"
        )) {
          throw new Error("Invalid Titanic summary response");
        }
        if (active) {
          setSummaryStats(summary_stats);
          setSummaryStatus("loaded");
        }
      })
      .catch(() => {
        if (active) setSummaryStatus("error");
      });

    return () => {
      active = false;
    };
  }, []);

  const handlePredict = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (predicting) return;

    setPrediction(null);
    setPredictionError("");
    setPredicting(true);
    try {
      const result = await api<{ survived: boolean }>("/titanic/predict", {
        gender,
        age: Number(age),
        cabin_class: cabinClass,
      });
      if (typeof result?.survived !== "boolean") {
        throw new Error("예측 응답이 올바르지 않습니다.");
      }
      setPrediction(result.survived);
    } catch (error) {
      setPredictionError(error instanceof Error ? error.message : "생존 예측에 실패했습니다.");
    } finally {
      setPredicting(false);
    }
  };

  return (
    <section
      aria-label="타이타닉 생존자 예측"
      className="mt-6 rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <Image src={titanicIcon} alt="" aria-hidden="true" className="size-8 shrink-0 dark:invert" />
          <div>
            <h1 className="text-xl font-bold tracking-tight">타이타닉 생존자 예측</h1>
            <p className="text-xs text-muted-foreground">Titanic · Machine Learning Project</p>
          </div>
        </div>
        <span className="rounded-full border border-border bg-muted/60 px-3 py-1 text-xs font-medium text-muted-foreground">
          실습 프로젝트 01
        </span>
      </div>

      <ol className="grid grid-cols-2 gap-2 py-4 text-sm text-muted-foreground sm:grid-cols-4">
        {PIPELINE_STEPS.map((step) => (
          <li key={step} className="font-medium">
            {step}
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {summaryStatus === "loading" && (
          <p role="status" className="col-span-full text-sm text-muted-foreground">요약 통계를 불러오는 중입니다.</p>
        )}
        {summaryStatus === "error" && (
          <p role="alert" className="col-span-full text-sm text-muted-foreground">요약 통계를 불러오지 못했습니다.</p>
        )}
        {summaryStats.map(({ label, value }) => (
          <Link href={titanicDataPages[label] ? `/titanic/data/${titanicDataPages[label]}` : "/titanic/data"} key={label} className="rounded-xl border border-border p-4 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-2 text-2xl font-bold">{value}{label === "학습 데이터 생존율" && "%"}</p>
          </Link>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-border p-5">
          <h2 className="text-base font-bold">알고리즘 성능 비교</h2>
          <p className="mt-1 text-xs text-muted-foreground">정확도 · 예시 데이터</p>

          <ul className="mt-5 flex flex-col gap-4">
            {MODEL_SCORES.map(({ name, accuracy }) => (
              <li key={name}>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{name}</span>
                  <span className="font-medium">{accuracy}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-slate-500/75"
                    style={{ width: `${accuracy}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>

        <form onSubmit={handlePredict} className="flex flex-col rounded-xl border border-border p-5">
          <h2 className="text-base font-bold">나의 생존 가능성 예측</h2>
          <p className="mt-1 text-xs text-muted-foreground">내가 타이타닉에 탑승했다면?</p>

          <div className="mt-4 flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="titanic-gender" className="text-xs text-muted-foreground">성별</Label>
              <select
                id="titanic-gender"
                value={gender}
                onChange={(event) => setGender(event.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <option value="여성">여성</option>
                <option value="남성">남성</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="titanic-age" className="text-xs text-muted-foreground">나이</Label>
              <Input
                id="titanic-age"
                type="number"
                min={0}
                max={120}
                value={age}
                onChange={(event) => setAge(event.target.value)}
                className="h-10"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="titanic-cabin" className="text-xs text-muted-foreground">객실 등급</Label>
              <select
                id="titanic-cabin"
                value={cabinClass}
                onChange={(event) => setCabinClass(event.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <option value="1등석">1등석</option>
                <option value="2등석">2등석</option>
                <option value="3등석">3등석</option>
              </select>
            </div>

            <Button
              type="submit"
              disabled={predicting}
              className="mt-1 h-10 w-full cursor-pointer bg-slate-700 text-white hover:bg-slate-600"
            >
              {predicting ? "예측 중…" : "생존 예측하기"}
            </Button>
          </div>

          {predictionError && <p role="alert" className="mt-4 text-sm text-destructive">{predictionError}</p>}
          {prediction !== null && (
            <div role="status" className="mt-4 rounded-xl border border-border p-4 text-center">
              <p className="text-xs text-muted-foreground">예측 결과 예시</p>
              <p className={`mt-1 text-2xl font-bold ${prediction ? "text-emerald-500" : "text-rose-500"}`}>
                {prediction ? "생존" : "사망"}
              </p>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
