"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { COLUMNS, columnLabel, type PreprocessResult, scaleKind } from "./meta";

const PAGE_SIZE = 20;

export function PreprocessResultView({ result }: { result: PreprocessResult | null }) {
  const [changedOnly, setChangedOnly] = useState(false);
  const [page, setPage] = useState(0);

  if (!result) {
    return (
      <p className="mt-4 rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
        02에서 처리 방법을 고르고 전처리 적용을 누르면 결과가 표시됩니다.
      </p>
    );
  }

  const rows = changedOnly ? result.rows.filter(row => row.changed.length) : result.rows;
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pageCount - 1);
  const pageRows = rows.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const pclass = result.scales.find(item => item.column === "Pclass");
  const summary = [
    ["처리 전", `${result.before_count}명`],
    ["처리 후", `${result.after_count}명`],
    ["선택 피처", `${result.selected_count}개`],
    ["제외 피처", `${result.excluded_count}개`],
  ];
  const showRows = (value: boolean) => {
    setChangedOnly(value);
    setPage(0);
  };

  return (
    <div className="mt-4 flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {summary.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-border p-4">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 text-lg font-bold">{value}</p>
          </div>
        ))}
      </div>

      <details className="rounded-2xl border border-border p-4 text-sm">
        <summary className="cursor-pointer font-bold">
          피처별 분석 척도{pclass && ` · 객실 등급은 ${pclass.scale}척도로 적용`}
        </summary>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {result.scales.map(({ column, scale }) => (
            <li key={column} className="flex justify-between gap-2 rounded-lg bg-muted/50 px-3 py-2">
              <span>{columnLabel(column)}</span>
              <span><span className="font-bold">{scale}</span> <span className="text-xs text-muted-foreground">{scaleKind(scale)}</span></span>
            </li>
          ))}
        </ul>
      </details>

      <p className="text-sm text-muted-foreground">채운 결측값 {result.filled_count}건</p>
      <div className="flex gap-2">
        <Button type="button" variant={changedOnly ? "outline" : "default"} className="rounded-xl" aria-pressed={!changedOnly}
          onClick={() => showRows(false)}>전체 결과</Button>
        <Button type="button" variant={changedOnly ? "default" : "outline"} className="rounded-xl" aria-pressed={changedOnly}
          onClick={() => showRows(true)}>변경된 행만</Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p>{rows.length}명 · {current + 1} / {pageCount} 페이지</p>
        <p className="text-xs text-muted-foreground">↔ 좌우로 스크롤해 모든 열을 확인하세요.</p>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" className="rounded-lg" disabled={current === 0}
            onClick={() => setPage(current - 1)}>이전</Button>
          <Button type="button" variant="outline" size="sm" className="rounded-lg" disabled={current >= pageCount - 1}
            onClick={() => setPage(current + 1)}>다음</Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border">
        <table aria-label="전처리 결과" className="w-full text-left text-sm tabular-nums [&_td]:px-4 [&_td]:py-3 [&_th]:px-4 [&_th]:py-3">
          <thead className="bg-muted/60">
            <tr>
              {result.columns.map(column => (
                <th key={column} scope="col" className="whitespace-nowrap font-bold">{columnLabel(column)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.map(({ values, changed }) => (
              <tr key={values.PassengerId ?? JSON.stringify(values)} className="border-t border-border/60">
                {result.columns.map(column => (
                  <td key={column} className={`${column === "Name" ? "min-w-48" : "whitespace-nowrap"} ${
                    changed.includes(column) ? "bg-amber-500/15 font-bold text-amber-600 dark:text-amber-400" : ""}`}>
                    {values[column] ?? ""}
                  </td>
                ))}
              </tr>
            ))}
            {!pageRows.length && (
              <tr><td colSpan={result.columns.length} className="text-center text-muted-foreground">변경된 행이 없습니다.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        강조된 칸은 전처리로 값이 바뀐 곳입니다. 열 이름은 {COLUMNS.length}개 원본 컬럼 중 선택한 컬럼과 정답 컬럼입니다.
      </p>
    </div>
  );
}
