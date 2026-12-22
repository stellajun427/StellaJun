import Link from "next/link";
import { Bot, ClipboardList, Inbox, Megaphone, UserRound } from "lucide-react";
import { MyAgentCard } from "./MyAgentCard";

type Agent = { name?: string; role: string; duty: string; href?: string };
type Team = { team: string; agents: Agent[] };

// 임시 에이전트 목록입니다. 캐릭터 이미지와 실제 에이전트 연결은 나중에 추가합니다.
const TEAMS: Team[] = [
  {
    team: "4팀",
    agents: [
      { name: "김현기", role: "별자리 운세", duty: "별자리 운세 담당 에이전트" },
      { name: "최승권", role: "궁합", duty: "궁합 담당 에이전트" },
      { name: "김준원", role: "꿈해몽", duty: "꿈해몽 담당 에이전트" },
      { name: "국경민", role: "성격 유형 검사", duty: "성격 유형 검사 담당 에이전트" },
    ],
  },
  { team: "안내", agents: [{ role: "리셉셔니스트", duty: "방문자 응대 · 업무 배정" }] },
  {
    team: "기획",
    agents: [
      { role: "프로젝트 매니저", duty: "작업 분배 · 진행 관리" },
      { role: "리서처", duty: "자료 조사 · 요약" },
    ],
  },
  {
    team: "개발",
    agents: [
      { role: "프론트엔드 개발자", duty: "화면 구현" },
      { role: "백엔드 개발자", duty: "API · 데이터 처리" },
      { role: "QA 엔지니어", duty: "테스트 · 검증" },
    ],
  },
  { team: "데이터", agents: [{ role: "데이터 분석가", duty: "분석 · 시각화" }] },
  { team: "상담", agents: [{ role: "사주 상담사", duty: "사주 풀이 · 페르소나 관리", href: "/admin/saju" }] },
  { team: "운영", agents: [{ role: "메일 관리자", duty: "메일 목록 확인 · 메일 쓰기", href: "/admin/mail" }] },
];

const BOARDS = [
  { title: "공지", icon: Megaphone },
  { title: "작업 요청", icon: Inbox },
  { title: "작업 결과", icon: ClipboardList },
];

const agentCount = TEAMS.reduce((count, { agents }) => count + agents.length, 0);

function SectionTitle({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-lg font-semibold">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
    </div>
  );
}

function Portrait({ className }: { className: string }) {
  return (
    <div className={`grid place-items-center rounded-xl border border-dashed bg-muted text-muted-foreground ${className}`}>
      <UserRound className="size-1/3" aria-hidden="true" />
    </div>
  );
}

export default function AdminPage() {
  return (
    <main className="mx-auto w-[calc(100%-2rem)] max-w-[70rem] flex-1 py-10 md:w-[70%]">
      <p className="text-sm text-muted-foreground">관리자</p>
      <h1 className="text-2xl font-bold tracking-tight">멀티 에이전트 사무실</h1>
      <MyAgentCard />

      <section aria-labelledby="lobby" className="mt-6 flex flex-col gap-5 rounded-2xl border bg-card p-6 sm:flex-row sm:items-center">
        <Portrait className="size-28 shrink-0" />
        <div>
          <p className="text-xs font-medium tracking-wide text-muted-foreground">로비 · 리셉셔니스트</p>
          <h2 id="lobby" className="mt-1 text-xl font-semibold">사무실에 오신 걸 환영해요.</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            필요한 일을 말씀해 주시면 담당 에이전트에게 연결해 드립니다. (에이전트 연결은 준비 중입니다)
          </p>
        </div>
      </section>

      <section className="mt-10">
        <SectionTitle title="에이전트" description="팀별 에이전트입니다. 캐릭터는 나중에 추가합니다." />
        <div className="grid gap-6">
          {TEAMS.map(({ team, agents }) => (
            <div key={team}>
              <h3 className="mb-2 text-sm font-semibold text-muted-foreground">{team}</h3>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {agents.map(({ name, role, duty, href }) => (
                  <li key={name ?? role} className={`relative rounded-xl border bg-card p-3 ${href ? "transition-colors hover:border-foreground/40" : ""}`}>
                    <Portrait className="aspect-square w-full" />
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <p className="font-medium">
                        {href ? (
                          <Link href={href} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring">
                            {name ?? role}
                          </Link>
                        ) : name ?? role}
                      </p>
                      <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{href ? "사용 가능" : "준비 중"}</span>
                    </div>
                    {name && <p className="mt-1 text-sm">{role}</p>}
                    <p className="mt-1 text-xs text-muted-foreground">{duty}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <SectionTitle title="사무실 현황" />
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["등록 에이전트", `${agentCount}명`],
            ["작동 중", "0명"],
            ["오늘 처리한 작업", "—"],
            ["대기 중인 요청", "—"],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border bg-card p-4">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
          <Bot className="size-3.5" aria-hidden="true" /> 에이전트가 연결되면 실제 작동 현황이 표시됩니다.
        </p>
      </section>

      <section className="mt-10">
        <SectionTitle title="게시판" />
        <div className="grid gap-3 md:grid-cols-3">
          {BOARDS.map(({ title, icon: Icon }) => (
            <div key={title} className="rounded-xl border bg-card p-4">
              <h3 className="flex items-center gap-2 font-medium">
                <Icon className="size-4 text-muted-foreground" aria-hidden="true" /> {title}
              </h3>
              <p className="mt-6 mb-4 text-center text-sm text-muted-foreground">등록된 글이 없습니다.</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
