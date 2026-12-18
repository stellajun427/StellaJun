export type CrimeTypeData = {
  year: number;
  crime_types: string[];
  rows: { gu: string; clearance_rate: number; rates: Record<string, number | null> }[];
};

/** White at 0% to dark red at 100%. Values above 100% keep the darkest color but show the real number. */
function cellColor(rate: number) {
  const ratio = Math.min(rate, 100) / 100;
  return `rgba(165, 15, 21, ${0.08 + ratio * 0.82})`;
}

export function CrimeHeatmap({ data }: { data: CrimeTypeData }) {
  const over100 = data.rows.reduce(
    (count, row) => count + Object.values(row.rates).filter((rate) => rate !== null && rate > 100).length,
    0,
  );

  return (
    <div className="rounded-2xl border bg-card p-4">
      <div className="max-h-[36rem] overflow-auto">
        <table className="w-full border-separate border-spacing-0.5 text-center text-xs">
          <caption className="mb-3 text-left text-sm text-muted-foreground">
            {data.year}년 자치구 × 범죄 유형별 검거율(%) · 전체 검거율 높은 순
          </caption>
          <thead className="sticky top-0 bg-card">
            <tr>
              <th className="px-2 py-2 text-left">자치구</th>
              <th className="px-2 py-2">전체</th>
              {data.crime_types.map((crime) => <th key={crime} className="px-2 py-2">{crime}</th>)}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row) => (
              <tr key={row.gu}>
                <th scope="row" className="px-2 py-1.5 text-left font-medium">{row.gu}</th>
                <td className="px-2 py-1.5 font-semibold tabular-nums">{row.clearance_rate.toFixed(1)}</td>
                {data.crime_types.map((crime) => {
                  const rate = row.rates[crime];
                  return rate === null
                    ? <td key={crime} className="px-2 py-1.5 text-muted-foreground">–</td>
                    : (
                      <td
                        key={crime}
                        className={`px-2 py-1.5 tabular-nums ${rate >= 60 ? "text-white" : "text-neutral-900"}`}
                        style={{ background: cellColor(rate) }}
                      >
                        {rate.toFixed(1)}
                      </td>
                    );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        색은 100%에서 가장 진합니다. 100%를 넘는 칸 {over100}개도 값은 그대로 표시합니다.
        범죄 통계는 경찰관서 주소지 기준이라, 다른 구에서 일어난 사건의 검거가 포함될 수 있습니다.
      </p>
    </div>
  );
}
