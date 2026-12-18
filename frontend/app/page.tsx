import Link from "next/link";
import { ArrowRight, BrainCircuit, Cctv, Ship, type LucideIcon } from "lucide-react";

type Project = {
  category: string;
  title: string;
  description: string;
  tags: string[];
  icon: LucideIcon;
  href?: string;
};

const PROJECTS: Project[] = [
  {
    category: "머신러닝",
    title: "내가 1912년에 타이타닉에 탑승했다면 살아남았을까?",
    description: "타이타닉 승객의 정보를 바꿔 생존 여부를 모의 예측하고, 머신러닝 모델별 정확도를 비교해 보세요.",
    tags: ["승객 데이터", "생존 예측", "모델 비교"],
    icon: Ship,
    href: "/titanic",
  },
  {
    category: "데이터 분석",
    title: "내가 서울시장이라면 CCTV 1,000대를 어디에 배분할까?",
    description: "서울시 자치구별 범죄 발생 현황과 경찰서별 검거 지표를 분석하고, Folium으로 지도에 시각화해 보세요.",
    tags: ["Python", "Folium", "공공데이터"],
    icon: Cctv,
    href: "/seoul-cctv",
  },
  {
    category: "규칙 기반 AI",
    title: "AI는 나에 대해 얼마나 알 수 있을까?",
    description: "사주팔자부터 성격 유형, 타로, 궁합까지 다양한 알고리즘과 생성형 AI를 결합해 나를 탐색해 보세요.",
    tags: ["Rule Engine", "Gemini API", "PWA"],
    icon: BrainCircuit,
    href: "/saju",
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto w-[calc(100%-2rem)] max-w-[80rem] flex-1 py-10">
      <h1 className="sr-only">실습 프로젝트</h1>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {PROJECTS.map(({ category, title, description, tags, icon: Icon, href }) => (
          <article key={title} className={`relative flex flex-col overflow-hidden rounded-2xl bg-card text-card-foreground transition-colors ${href ? "hover:bg-accent" : ""}`}>
            <div aria-hidden="true" className="relative h-48 bg-muted">
              <Icon className="absolute inset-0 m-auto size-28 text-muted-foreground/30" strokeWidth={1} />
              <span className="absolute -bottom-7 left-6 grid size-14 place-items-center rounded-2xl bg-blue-600 text-white shadow-lg">
                <Icon className="size-7" />
              </span>
            </div>
            <div className="flex flex-1 flex-col px-5 pt-6 pb-6">
              <p className="text-center text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">{category}</span> · 실습 프로젝트
              </p>
              <h2 className="mt-4 text-center text-lg leading-snug font-bold text-balance">{title}</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{description}</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <li key={tag} className="rounded-md bg-muted px-2 py-1 text-xs">{tag}</li>
                ))}
              </ul>
              <div className="mt-auto pt-10">
                {href ? (
                  <Link href={href} className="inline-flex items-center gap-2 text-sm font-semibold underline underline-offset-4 after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring">
                    프로젝트 상세보기 <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <span className="text-sm text-muted-foreground">준비 중</span>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
