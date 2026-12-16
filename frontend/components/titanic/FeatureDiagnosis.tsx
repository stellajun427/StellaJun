"use client";

import { Check, Lock, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { api } from "../../api";
import {
  AGE_METHODS, type AgeMethod, COLUMNS, DERIVED_FEATURES, type FeatureStat, LABEL_COLUMN,
  type PclassScale, type PreprocessResult, RECOMMENDED_EXCLUDED, type Scale, scaleKind, selectClass,
} from "./meta";

const FEATURE_KEYS = COLUMNS.map(({ key }) => key).filter(key => key !== LABEL_COLUMN);

function ScaleCell({ scale }: { scale: Scale }) {
  return <><span className="font-bold">{scale}</span> <span className="text-xs text-muted-foreground">{scaleKind(scale)}</span></>;
}

function CheckBox({ checked, label, onChange }: { checked: boolean; label: string; onChange: () => void }) {
  return (
    <label className="relative inline-flex size-4 cursor-pointer items-center justify-center">
      <input type="checkbox" className="peer sr-only" aria-label={label} checked={checked} onChange={onChange} />
      <span className="size-4 rounded-[4px] border border-input bg-background peer-checked:border-transparent peer-checked:bg-transparent peer-focus-visible:ring-2 peer-focus-visible:ring-ring" />
      {checked && <Check className="absolute size-4 stroke-[3]" aria-hidden="true" />}
    </label>
  );
}

export function FeatureDiagnosis({ stats, onApplied }: {
  stats: FeatureStat[];
  onApplied: (result: PreprocessResult) => void;
}) {
  const [selected, setSelected] = useState<string[]>(FEATURE_KEYS);
  const [ageMethod, setAgeMethod] = useState<AgeMethod>("유지");
  const [pclassScale, setPclassScale] = useState<PclassScale>("서열");
  const [scaleOpen, setScaleOpen] = useState(false);
  const [hideExcluded, setHideExcluded] = useState(false);
  const [derived, setDerived] = useState<Record<string, string | null>>({});
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");

  const toggle = (key: string) =>
    setSelected(prev => prev.includes(key) ? prev.filter(item => item !== key) : [...prev, key]);
  const derivedCount = Object.values(derived).filter(value => value !== null).length;

  const apply = async () => {
    setError("");
    setApplying(true);
    try {
      const result = await api<PreprocessResult>("/titanic/preprocess", {
        columns: [LABEL_COLUMN, ...selected],
        age_method: ageMethod,
        pclass_scale: pclassScale,
      });
      if (!Array.isArray(result?.rows) || !Array.isArray(result.columns)) {
        throw new Error("전처리 응답이 올바르지 않습니다.");
      }
      onApplied(result);
      document.getElementById("titanic-03")?.scrollIntoView({ behavior: "smooth" });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "전처리를 적용하지 못했습니다.");
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="mt-4 flex flex-col gap-4">
      <div className="rounded-2xl border border-border p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold">측정 척도 · 명–서–등–비 (NOIR)</p>
            <p className="mt-1 text-sm text-muted-foreground">
              원본에는 등간척도가 없습니다. 객실 등급은 분석 목적에 따라 순서를 반영하거나 그룹만 구분할 수 있습니다.
            </p>
          </div>
          <Button type="button" variant="outline" className="rounded-xl" aria-expanded={scaleOpen}
            onClick={() => setScaleOpen(value => !value)}>
            <SlidersHorizontal aria-hidden="true" /> 측정 척도 설정
          </Button>
        </div>
        {scaleOpen && (
          <fieldset className="mt-4 flex flex-wrap items-center gap-4 border-t border-border pt-4 text-sm">
            <legend className="sr-only">객실 등급 측정 척도</legend>
            <span className="font-medium">객실 등급(Pclass)</span>
            {([["서열", "순서 반영 (1등석 > 2등석 > 3등석)"], ["명목", "그룹만 구분"]] as const).map(([value, text]) => (
              <label key={value} className="flex cursor-pointer items-center gap-2">
                <input type="radio" name="pclass-scale" className="accent-primary" value={value}
                  checked={pclassScale === value} onChange={() => setPclassScale(value)} />
                <span className="font-bold">{value}</span><span className="text-muted-foreground">{text}</span>
              </label>
            ))}
          </fieldset>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="text-muted-foreground">
          원본 {COLUMNS.length}개 · <span className="font-bold text-foreground">선택 피처 {selected.length}개</span>
          {" "}· 제외 {FEATURE_KEYS.length - selected.length}개 · 정답 1개
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" className="rounded-xl" onClick={() => setSelected(FEATURE_KEYS)}>전체 선택</Button>
          <Button type="button" variant="outline" className="rounded-xl"
            onClick={() => setSelected(FEATURE_KEYS.filter(key => !RECOMMENDED_EXCLUDED.includes(key)))}>추천 선택</Button>
          <label className="ml-2 flex cursor-pointer items-center gap-2">
            <CheckBox checked={hideExcluded} label="제외한 컬럼 숨기기" onChange={() => setHideExcluded(value => !value)} />
            제외한 컬럼 숨기기
          </label>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border">
        <table aria-label="데이터 진단 및 전처리" className="w-full whitespace-nowrap text-left text-sm tabular-nums [&_td]:px-4 [&_td]:py-3 [&_th]:px-4">
          <thead className="bg-muted/60 text-sm">
            <tr className="[&_th]:py-3 [&_th]:font-bold">
              <th className="w-14">사용</th><th>컬럼</th><th>자료형</th><th>측정 척도</th>
              <th>결측 건수·비율</th><th>이상치 후보</th><th className="w-48">처리 방법</th>
            </tr>
          </thead>
          <tbody>
            {COLUMNS.map(({ key, label, scale }) => {
              const stat = stats.find(item => item.key === key);
              const isLabel = key === LABEL_COLUMN;
              const enabled = isLabel || selected.includes(key);
              if (!stat || (hideExcluded && !enabled)) return null;
              const columnScale = key === "Pclass" ? pclassScale : scale;
              return (
                <tr key={key} className={enabled ? "" : "text-muted-foreground"}>
                  <td>
                    {isLabel
                      ? <Lock className="size-4 text-muted-foreground" aria-label="정답 컬럼은 항상 사용" />
                      : <CheckBox checked={enabled} label={`${label} 사용`} onChange={() => toggle(key)} />}
                  </td>
                  <th scope="row" className="font-bold">{label}({key})</th>
                  <td className="text-muted-foreground">{stat.dtype}</td>
                  <td><ScaleCell scale={columnScale} /></td>
                  <td>{stat.missing}건 · {stat.missing_rate}%</td>
                  <td>
                    {stat.outliers ? (
                      <>
                        <span className="font-medium">{stat.outliers.count}건</span>
                        <span className="block text-xs text-muted-foreground">
                          {stat.outliers.lower} 미만 · {stat.outliers.upper} 초과
                        </span>
                      </>
                    ) : "—"}
                  </td>
                  <td className="font-bold">
                    {isLabel ? "정답 컬럼" : !enabled ? <span className="font-normal">제외</span> : key === "Age" ? (
                      <select aria-label="나이 처리 방법" className={selectClass} value={ageMethod}
                        onChange={event => setAgeMethod(event.target.value as AgeMethod)}>
                        {AGE_METHODS.map(method => <option key={method}>{method}</option>)}
                      </select>
                    ) : "유지"}
                  </td>
                </tr>
              );
            })}
            <tr className="bg-muted/40">
              <td colSpan={7} className="text-sm">
                <span className="font-bold">파생 피처 · {derivedCount}개 선택</span>
                <span className="ml-3 text-xs text-muted-foreground">연습용 선택입니다. 전처리 결과에는 반영되지 않습니다.</span>
              </td>
            </tr>
            {DERIVED_FEATURES.map(({ key, label, dtype, scale, method }) => {
              const checked = key in derived && derived[key] !== null;
              return (
                <tr key={key}>
                  <td>
                    <CheckBox checked={checked} label={`${label} 파생 피처 선택`} onChange={() => setDerived(prev => ({
                      ...prev, [key]: checked ? null : (Array.isArray(method) ? "" : method),
                    }))} />
                  </td>
                  <th scope="row" className="font-bold">{label}({key})</th>
                  <td className="text-muted-foreground">{dtype}</td>
                  <td><ScaleCell scale={scale} /></td>
                  <td>—</td><td>—</td>
                  <td className="font-bold">
                    {Array.isArray(method) ? (
                      <select aria-label={`${label} 생성 방법`} className={selectClass} disabled={!checked}
                        value={derived[key] ?? ""} onChange={event => setDerived(prev => ({ ...prev, [key]: event.target.value }))}>
                        <option value="" disabled>방법 선택</option>
                        {method.map(option => <option key={option}>{option}</option>)}
                      </select>
                    ) : method}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <p className="text-sm text-muted-foreground">
          추천 선택은 승객 번호, 이름, 승차권 번호, 객실 번호를 제외합니다. 체크를 해제한 열은 학습 입력과 결과 표에서 빠지며 원본은 유지됩니다.
        </p>
        <Button type="button" className="h-11 shrink-0 rounded-xl px-6 font-bold" disabled={applying || !selected.length} onClick={apply}>
          {applying ? "적용 중…" : "전처리 적용"}
        </Button>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!selected.length && <p role="status" className="text-sm text-muted-foreground">학습에 사용할 피처를 하나 이상 선택하세요.</p>}
    </div>
  );
}
