import { ArrowUpRight, Cctv } from "lucide-react";
import { SeoulCctvView } from "./SeoulCctvView";

const SOURCES = [
  {
    category: "안전",
    title: "서울시 5대 범죄 발생현황 통계",
    description: "자치구별 살인·강도·강간·절도·폭력의 발생 건수와 검거 건수",
    file: "crime.csv → 2021년",
    href: "https://data.seoul.go.kr/bsp/wgs/dataView/data300View/481.do",
  },
  {
    category: "일반행정",
    title: "서울시 자치구별 CCTV 설치현황",
    description: "자치구별 방범용 CCTV 누적 설치 대수",
    file: "cctv.xlsx → 2025년",
    href: "https://data.seoul.go.kr/dataList/OA-21097/F/1/datasetView.do",
  },
  {
    category: "인구/가구",
    title: "서울시 주민등록 세대 및 인구 통계",
    description: "자치구별 세대 수와 인구 수",
    file: "population.csv → 2025년",
    href: "https://data.seoul.go.kr/bsp/wgs/dataView/data300View/109.do",
  },
];

const MERGE_INPUTS = [
  ["Crime", "범죄 발생·검거"],
  ["CCTV", "설치 대수"],
  ["Population", "세대·인구"],
  ["Police", "구별 경찰서 수"],
];

export default function SeoulCctvPage() {
  return (
    <main className="mx-auto w-[calc(100%-2rem)] max-w-[70rem] flex-1 py-10 md:w-[70%]">
      <header className="rounded-2xl bg-card p-8 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-blue-600 text-white">
          <Cctv className="size-8" aria-hidden="true" />
        </span>
        <p className="mt-5 text-xs text-muted-foreground">Seoul CCTV · 데이터 분석 실습 프로젝트</p>
        <h1 className="mt-2 text-2xl font-bold text-balance md:text-3xl">내가 서울시장이라면 CCTV 1,000대를 어디에 배분할까?</h1>
      </header>

      <SeoulCctvView
        staticSections={{
          "data-collection": (
            <section className="mt-10">
              <h2 className="flex items-baseline gap-3 text-xl font-bold">
                <span className="text-sm text-red-500">01</span>데이터 수집
              </h2>
              <ul className="mt-5 grid gap-4 md:grid-cols-3">
                {SOURCES.map((source) => (
                  <li key={source.title} className="flex flex-col rounded-xl bg-card p-5">
                    <p className="text-xs text-muted-foreground">{source.category} · 서울 열린데이터광장</p>
                    <h3 className="mt-2 font-semibold">{source.title}</h3>
                    <p className="mt-2 text-sm text-muted-foreground">{source.description}</p>
                    <p className="mt-3 w-fit rounded-md bg-muted px-2 py-1 text-xs">{source.file}</p>
                    <a
                      href={source.href}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-semibold underline underline-offset-4"
                    >
                      데이터 원문 보기 <ArrowUpRight className="size-4" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ),
          "data-merge": (
            <section className="mt-10">
              <h2 className="flex items-baseline gap-3 text-xl font-bold">
                <span className="text-sm text-red-500">02</span>데이터 병합
              </h2>
              <ol className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
                {MERGE_INPUTS.map(([name, label]) => (
                  <li key={name} className="rounded-xl border p-4 text-center">
                    <p className="font-semibold">{name}</p>
                    <p className="text-xs text-muted-foreground">{label}</p>
                  </li>
                ))}
              </ol>
              <div className="mt-3 rounded-xl bg-card p-5 text-center">
                <p className="font-semibold">자치구(gu)를 공통 키로 병합 → 25개 구 × 1행</p>
                <code className="mt-2 block text-xs text-muted-foreground">seoul_merged.csv</code>
              </div>
              <p className="mt-4 rounded-xl border border-amber-500/50 p-4 text-sm leading-relaxed">
                <b>해석할 때 주의하세요.</b> 범죄는 2021년, CCTV와 인구는 2025년 자료라서 연도가 다릅니다.
                범죄 통계는 경찰관서 주소지를 기준으로 자치구를 나누므로 실제 사건 발생 위치와 다를 수 있고,
                CCTV 대수와 범죄 건수가 함께 움직여도 인과관계라고 단정할 수 없습니다.
              </p>
            </section>
          ),
        }}
      />
    </main>
  );
}
