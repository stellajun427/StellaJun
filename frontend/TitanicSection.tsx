"use client";

import Image from "next/image";
import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FeatureDiagnosis } from "@/components/titanic/FeatureDiagnosis";
import { type FeatureStat, type PreprocessResult } from "@/components/titanic/meta";
import { PreprocessResultView } from "@/components/titanic/PreprocessResultView";
import { SectionHeading, TitanicToc } from "@/components/titanic/TitanicToc";
import { api } from "./api";
import { titanicDataPages } from "./app/titanic/data/routes";
import titanicIcon from "./assets/titanic-icon.png";

type SummaryStat = { label: string; value: number };
type ModelScore = { name: string; mean: number; std: number };
type Loadable<T> = T | "loading" | "error";

const selectStyle = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

function Status({ state, what }: { state: "loading" | "error"; what: string }) {
  return state === "loading"
    ? <p role="status" className="mt-4 text-sm text-muted-foreground">{what}을 불러오는 중입니다.</p>
    : <p role="alert" className="mt-4 text-sm text-muted-foreground">{what}을 불러오지 못했습니다.</p>;
}

export function TitanicSection() {
  const [gender, setGender] = useState("여성");
  const [age, setAge] = useState("25");
  const [cabinClass, setCabinClass] = useState("1등석");
  const [prediction, setPrediction] = useState<{ survived: boolean; model: string } | null>(null);
  const [predicting, setPredicting] = useState(false);
  const [predictionError, setPredictionError] = useState("");

  const [summaryStats, setSummaryStats] = useState<Loadable<SummaryStat[]>>("loading");
  const [features, setFeatures] = useState<Loadable<FeatureStat[]>>("loading");
  const [models, setModels] = useState<Loadable<ModelScore[]>>("loading");
  const [result, setResult] = useState<PreprocessResult | null>(null);
  const [resultVersion, setResultVersion] = useState(0);

  useEffect(() => {
    let active = true;

    api<{ columns: FeatureStat[] }>("/titanic/features")
      .then(({ columns }) => {
        if (!Array.isArray(columns) || columns.some(stat => typeof stat?.key !== "string"
          || !Number.isInteger(stat.missing) || !Number.isFinite(stat.missing_rate))) {
          throw new Error("Invalid Titanic feature response");
        }
        if (active) setFeatures(columns);
      })
      .catch(() => { if (active) setFeatures("error"); });

    api<{ summary_stats: SummaryStat[] }>("/titanic")
      .then(({ summary_stats }) => {
        if (!Array.isArray(summary_stats) || summary_stats.some(stat =>
          typeof stat?.label !== "string" || typeof stat.value !== "number")) {
          throw new Error("Invalid Titanic summary response");
        }
        if (active) setSummaryStats(summary_stats);
      })
      .catch(() => { if (active) setSummaryStats("error"); });

    api<{ models: ModelScore[] }>("/titanic/models")
      .then(({ models: scores }) => {
        if (!Array.isArray(scores) || scores.some(score => typeof score?.name !== "string"
          || !Number.isFinite(score.mean) || !Number.isFinite(score.std))) {
          throw new Error("Invalid Titanic model response");
        }
        if (active) setModels(scores);
      })
      .catch(() => { if (active) setModels("error"); });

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
      const response = await api<{ survived: boolean; model: string }>("/titanic/predict", {
        gender,
        age: Number(age),
        cabin_class: cabinClass,
      });
      if (typeof response?.survived !== "boolean" || typeof response.model !== "string") {
        throw new Error("예측 응답이 올바르지 않습니다.");
      }
      setPrediction({ survived: response.survived, model: response.model });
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

      <TitanicToc />

      <section id="titanic-01" className="scroll-mt-6 pt-10">
        <SectionHeading id="titanic-01" />
        <p className="mt-2 text-sm text-muted-foreground">카드를 누르면 해당 데이터를 볼 수 있습니다.</p>
        {typeof summaryStats === "string" ? <Status state={summaryStats} what="요약 통계" /> : (
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {summaryStats.map(({ label, value }) => (
              <Link href={titanicDataPages[label] ? `/titanic/data/${titanicDataPages[label]}` : "/titanic/data"} key={label}
                className="rounded-2xl border border-border p-4 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="mt-2 text-2xl font-bold">{value}{label === "학습 데이터 생존율" && "%"}</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section id="titanic-02" className="scroll-mt-6 pt-12">
        <SectionHeading id="titanic-02" />
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          검색 조건과 관계없이 train.csv 전체를 사용합니다. 나이와 운임은 결측을 뺀 값 중 Q1 − 1.5 × IQR 미만 또는 Q3 + 1.5 × IQR
          초과를 이상치 후보로 표시합니다. IQR은 3사분위수와 1사분위수의 차이입니다.
        </p>
        {typeof features === "string" ? <Status state={features} what="피처 통계" /> : (
          <FeatureDiagnosis stats={features} onApplied={applied => {
            setResult(applied);
            setResultVersion(version => version + 1);
          }} />
        )}
      </section>

      <section id="titanic-03" className="scroll-mt-6 pt-12">
        <SectionHeading id="titanic-03" />
        <PreprocessResultView key={resultVersion} result={result} />
      </section>

      <section id="titanic-04" className="scroll-mt-6 pt-12">
        <SectionHeading id="titanic-04" />
        <p className="mt-2 text-sm text-muted-foreground">
          train.csv 891명 · 5겹 층화 교차검증 정확도(평균 ± 표준편차) · 성별, 호칭, 승선항, 객실 등급, 나이대, 운임을 학습에 사용
        </p>
        {typeof models === "string" ? <Status state={models} what="모델 점수" /> : (
          <ul className="mt-4 flex flex-col gap-4 rounded-2xl border border-border p-5">
            {models.map(({ name, mean, std }, index) => (
              <li key={name}>
                <div className="flex items-center justify-between text-sm">
                  <span className={index === 0 ? "font-bold" : "text-muted-foreground"}>
                    {name}{index === 0 && <span className="ml-2 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-600 dark:text-emerald-400">최고 점수</span>}
                  </span>
                  <span className="font-medium tabular-nums">{(mean * 100).toFixed(2)}% ± {(std * 100).toFixed(2)}</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div className={`h-full rounded-full ${index === 0 ? "bg-emerald-500/80" : "bg-slate-500/75"}`}
                    style={{ width: `${mean * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="titanic-05" className="scroll-mt-6 pt-12">
        <SectionHeading id="titanic-05" />
        <form onSubmit={handlePredict} className="mt-4 flex max-w-xl flex-col rounded-2xl border border-border p-5">
          <p className="text-sm text-muted-foreground">내가 타이타닉에 탑승했다면?</p>
          <p className="mt-1 text-xs text-muted-foreground">
            04에서 정확도가 가장 높은 모델로 예측합니다. 호칭은 같은 성별·연령대에서, 탑승 항구와 운임은 같은 객실 등급에서 가장 흔한 값으로 채웁니다.
          </p>

          <div className="mt-4 flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="titanic-gender" className="text-xs text-muted-foreground">성별</Label>
              <select id="titanic-gender" value={gender} onChange={(event) => setGender(event.target.value)} className={selectStyle}>
                <option value="여성">여성</option>
                <option value="남성">남성</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="titanic-age" className="text-xs text-muted-foreground">나이</Label>
              <Input id="titanic-age" type="number" required min={0} max={120} step="any" value={age}
                onChange={(event) => setAge(event.target.value)} className="h-10" />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="titanic-cabin" className="text-xs text-muted-foreground">객실 등급</Label>
              <select id="titanic-cabin" value={cabinClass} onChange={(event) => setCabinClass(event.target.value)} className={selectStyle}>
                <option value="1등석">1등석</option>
                <option value="2등석">2등석</option>
                <option value="3등석">3등석</option>
              </select>
            </div>

            <Button type="submit" disabled={predicting}
              className="mt-1 h-10 w-full cursor-pointer bg-slate-700 text-white hover:bg-slate-600">
              {predicting ? "예측 중…" : "생존 예측하기"}
            </Button>
          </div>

          {predictionError && <p role="alert" className="mt-4 text-sm text-destructive">{predictionError}</p>}
          {prediction !== null && (
            <div role="status" className="mt-4 rounded-xl border border-border p-4 text-center">
              <p className="text-xs text-muted-foreground">{prediction.model} 예측 결과</p>
              <p className={`mt-1 text-2xl font-bold ${prediction.survived ? "text-emerald-500" : "text-rose-500"}`}>
                {prediction.survived ? "생존" : "사망"}
              </p>
            </div>
          )}
        </form>
      </section>
    </section>
  );
}
