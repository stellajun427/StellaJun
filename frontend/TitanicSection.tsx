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

const FEATURES = [
  ["PassengerId", "승객 번호", "정수", "명목"],
  ["Pclass", "객실 등급", "정수", "서열"],
  ["Name", "이름", "문자열", "명목"],
  ["Sex", "성별", "문자열", "명목"],
  ["Age", "나이", "실수", "비율"],
  ["SibSp", "동승 형제자매·배우자 수", "정수", "비율"],
  ["Parch", "동승 부모·자녀 수", "정수", "비율"],
  ["Ticket", "승선권 번호", "문자열", "명목"],
  ["Fare", "운임", "실수", "비율"],
  ["Cabin", "객실 번호", "문자열", "명목"],
  ["Embarked", "승선 항구", "문자열", "명목"],
] as const;

type FeatureStat = { missing: number; missing_rate: number; outliers: number | null };
const selectStyle = "h-9 rounded-md border border-input bg-background px-2 text-sm focus-visible:ring-2 focus-visible:ring-ring";

function FeatureTable({ stats }: { stats: Record<string, FeatureStat> }) {
  const [excluded, setExcluded] = useState<string[]>(["PassengerId"]);
  const [methods, setMethods] = useState<Record<string, string>>({});
  const [usage, setUsage] = useState("전체");
  const [method, setMethod] = useState("");
  const rows = FEATURES.map(([key, label, type, scale]) => {
    const stat = stats[key];
    const numeric = scale === "비율";
    const options = ["미정", "그대로 유지"];
    if (stat.missing) {
      options.push("결측 행 제외", "최빈값 대체");
      if (numeric) options.push("평균값 대체", "중앙값 대체");
    }
    if (stat.outliers) options.push("이상치 경계값 처리", "이상치 행 제외");
    if (numeric) options.push("표준화");
    else options.push("원핫 인코딩");
    return { key, label, type, scale, stat, options, enabled: !excluded.includes(key), choice: methods[key] ?? "미정" };
  });
  const visible = rows.filter(({ enabled, choice }) =>
    (usage === "전체" || enabled === (usage === "사용")) && (!method || method === choice)
  );

  return (
    <section aria-label="피처 엔지니어링" className="mt-4 overflow-hidden rounded-xl border">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <h2 className="font-bold">피처 엔지니어링
          <span className="ml-2 text-xs font-medium text-muted-foreground">사용 {rows.length - excluded.length} / {rows.length}</span>
        </h2>
        <div className="flex flex-wrap gap-2">
          <select aria-label="사용 여부 필터" className={selectStyle} value={usage} onChange={e => setUsage(e.target.value)}>
            <option value="전체">사용 여부 전체</option>
            <option>사용</option>
            <option>미사용</option>
          </select>
          <select aria-label="처리 방법 필터" className={selectStyle} value={method} onChange={e => setMethod(e.target.value)}>
            <option value="">처리 방법 전체</option>
            {Array.from(new Set(rows.flatMap(row => row.options))).map(item => <option key={item}>{item}</option>)}
          </select>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table aria-label="학습 데이터 피처" className="w-full whitespace-nowrap text-left text-sm tabular-nums [&_td]:px-3 [&_th]:px-3 [&_th]:py-2">
          <thead className="bg-muted text-xs text-muted-foreground">
            <tr>
              <th>사용</th><th>피처</th><th>자료형</th><th>측정 척도</th>
              <th className="text-right">결측 건수</th><th className="text-right">결측률</th>
              <th className="text-right">이상치 후보</th><th>처리 방법</th>
            </tr>
          </thead>
          <tbody>
            {visible.map(({ key, label, type, scale, enabled, stat, choice, options }) => (
              <tr key={key} className={enabled ? "border-t hover:bg-muted/40" : "border-t bg-muted/40 text-muted-foreground"}>
                <td className="text-center">
                  <input type="checkbox" className="size-4 cursor-pointer accent-primary" aria-label={label + " 사용"}
                    checked={enabled} onChange={() => setExcluded(prev => enabled ? [...prev, key] : prev.filter(id => id !== key))} />
                </td>
                <th scope="row" className="font-medium">{label}<span className="block text-xs font-normal text-muted-foreground">{key}</span></th>
                <td>{type}</td><td>{scale}</td>
                <td className="text-right">{stat.missing}건</td>
                <td className="text-right">{stat.missing_rate.toFixed(2)}%</td>
                <td className="text-right">{stat.outliers === null ? "—" : stat.outliers + "건"}</td>
                <td>
                  <select aria-label={label + " 처리 방법"} className={selectStyle + " w-full disabled:opacity-50"}
                    disabled={!enabled} value={choice} onChange={e => setMethods({ ...methods, [key]: e.target.value })}>
                    {options.map(item => <option key={item}>{item}</option>)}
                  </select>
                </td>
              </tr>
            ))}
            {!visible.length && <tr><td colSpan={8} className="py-6 text-center text-muted-foreground">필터에 맞는 피처가 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col gap-3 border-t p-4 md:flex-row md:items-center md:justify-between">
        <p className="text-xs leading-5 text-muted-foreground">
          학습 데이터 기준 · 이상치 후보는 Q1 − 1.5×IQR부터 Q3 + 1.5×IQR까지의 범위를 벗어난 값입니다. — 표시는 미산정입니다.
          <br />생존 여부는 예측 대상입니다. 선택한 방법은 이 화면에서만 유지되며 학습 데이터에는 적용되지 않습니다.
        </p>
        <Button type="button" disabled>전처리 적용</Button>
      </div>
    </section>
  );
}

export function TitanicSection() {
  const [gender, setGender] = useState("여성");
  const [age, setAge] = useState("25");
  const [cabinClass, setCabinClass] = useState("1등석");
  const [prediction, setPrediction] = useState<boolean | null>(null);
  const [predicting, setPredicting] = useState(false);
  const [predictionError, setPredictionError] = useState("");

  const [summaryStats, setSummaryStats] = useState<SummaryStat[]>([]);
  const [features, setFeatures] = useState<Record<string, FeatureStat> | null>();
  const [summaryStatus, setSummaryStatus] = useState<"loading" | "loaded" | "error">("loading");

  useEffect(() => {
    let active = true;

    api<Record<string, FeatureStat>>("/titanic/features")
      .then(data => {
        if (!FEATURES.every(([key]) => {
          const stat = data[key];
          return Number.isInteger(stat?.missing) && Number.isFinite(stat.missing_rate)
            && (stat.outliers === null || Number.isInteger(stat.outliers));
        })) throw new Error("Invalid Titanic feature response");
        if (active) setFeatures(data);
      })
      .catch(() => {
        if (active) setFeatures(null);
      });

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

      {features ? <FeatureTable stats={features} /> : (
        <p className="mt-4 text-sm text-muted-foreground" role={features === null ? "alert" : "status"}>
          {features === null ? "피처 통계를 불러오지 못했습니다." : "피처 통계를 불러오는 중입니다."}
        </p>
      )}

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
