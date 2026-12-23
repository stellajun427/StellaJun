"use client";

import { useEffect, useState, type ReactNode } from "react";
import { api } from "@/api";
import { CalendarCheck, MessagesSquare, Monitor, Presentation, Sofa, UserRound, Users } from "lucide-react";
import { MY_TEAM, TEAMS, type Agent } from "../agents";
import { AdminBackLink } from "./AdminBackLink";

// 방 주인 순서: 김준원의 방이 첫 번째 방입니다.
const ROOM_ORDER = ["김준원", "김현기", "최승권", "국경민"];
const members = TEAMS.find(({ team }) => team === MY_TEAM)?.agents ?? [];
const ROOMS: Agent[] = ROOM_ORDER.flatMap((name) => members.filter((member) => member.name === name));
// 작업장에서 맡는 에이전트 역할
const WORKSHOP_ROLES: Record<string, string> = { 김준원: "퍼블리셔", 김현기: "아키텍트", 최승권: "디벨로퍼", 국경민: "DBA" };
const ROOM_TINTS = ["bg-emerald-500/10", "bg-sky-500/10", "bg-amber-500/10", "bg-violet-500/10"];

const POLL_MS = 10_000;

// 백엔드에서 지금 접속한 팀원 이름을 주기적으로 받아옵니다.
function useOnlineMembers() {
  const [online, setOnline] = useState<string[]>([]);
  useEffect(() => {
    let cancelled = false;
    const load = () => {
      api<{ online?: string[] }>("/presence/workshop")
        .then((data) => {
          if (!cancelled) setOnline(Array.isArray(data?.online) ? data.online : []);
        })
        .catch(() => {
          if (!cancelled) setOnline([]);
        });
    };
    load();
    const timer = window.setInterval(load, POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);
  return online;
}

const STATUSES = [
  { label: "접속", dot: "bg-emerald-500" },
  { label: "미접속", dot: "bg-muted-foreground/50" },
  { label: "회의 중", dot: "bg-sky-500" },
  { label: "자리 비움", dot: "bg-amber-500" },
];

const ACTIONS = [
  { label: "내 자리", icon: UserRound },
  { label: "팀 채팅", icon: MessagesSquare },
  { label: "회의실", icon: Users },
  { label: "작업 관리", icon: CalendarCheck },
];

function Desk({ name, role, online = false }: { name: string; role?: string; online?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-lg border bg-card px-3 py-2 text-center shadow-sm">
      <div className="flex items-end gap-1 text-muted-foreground">
        <Monitor className="size-5" aria-hidden="true" />
        <span className="grid size-7 place-items-center rounded-full bg-muted">
          <UserRound className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="flex items-center gap-1 text-sm font-medium">
        <span
          className={`size-2 rounded-full ${online ? "bg-emerald-500 shadow-[0_0_6px_2px] shadow-emerald-500/60" : "bg-muted-foreground/50"}`}
          aria-label={online ? "접속" : "미접속"}
        />
        {name}
      </p>
      {role && <p className="text-xs text-muted-foreground">{role}</p>}
    </div>
  );
}

function Room({ title, tint, children, className = "" }: { title: string; tint: string; children: ReactNode; className?: string }) {
  return (
    <section aria-label={title} className={`flex flex-col items-center gap-4 rounded-xl border p-4 ${tint} ${className}`}>
      <h2 className="rounded-md bg-foreground/80 px-3 py-1 text-xs font-semibold text-background">{title}</h2>
      <div className="flex flex-1 flex-wrap items-center justify-center gap-3">{children}</div>
    </section>
  );
}

function PersonRoom({ agent, index, online }: { agent: Agent; index: number; online: boolean }) {
  const owner = agent.name ?? agent.role;
  return (
    <Room title={`${owner}의 방`} tint={ROOM_TINTS[index % ROOM_TINTS.length]}>
      <Desk name={WORKSHOP_ROLES[owner] ? `${owner} ${WORKSHOP_ROLES[owner]}` : owner} online={online} />
    </Room>
  );
}

export function Workshop() {
  const online = useOnlineMembers();
  const isOnline = (agent: Agent | undefined) => Boolean(agent?.name && online.includes(agent.name));
  const [first, second, third, fourth] = ROOMS;

  return (
    <main className="mx-auto flex w-[calc(100%-2rem)] max-w-[80rem] flex-1 flex-col gap-4 py-6">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold tracking-tight">{MY_TEAM} 작업장</h1>
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            접속 {ROOMS.filter(isOnline).length} / {ROOMS.length}
          </span>
        </div>
        <AdminBackLink />
      </header>

      <div className="grid gap-3 rounded-2xl border-4 border-amber-900/40 bg-amber-100/40 p-3 md:grid-cols-[1fr_1.1fr_1fr] md:grid-rows-[auto_1fr_auto] dark:bg-amber-950/20">
        {first && <PersonRoom agent={first} index={0} online={isOnline(first)} />}
        <Room title="강사실" tint="bg-teal-500/10">
          <Desk name="강사" />
        </Room>
        {second && <PersonRoom agent={second} index={1} online={isOnline(second)} />}

        {third && <PersonRoom agent={third} index={2} online={isOnline(third)} />}
        <Room title="중앙 회의실" tint="bg-purple-500/10">
          <div className="grid size-36 place-items-center rounded-full border-4 border-amber-900/30 bg-amber-200/60 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">
            <Presentation className="size-6" aria-hidden="true" />
          </div>
        </Room>
        {fourth && <PersonRoom agent={fourth} index={3} online={isOnline(fourth)} />}

        <Room title="공용 로비" tint="bg-muted/60" className="md:col-span-3">
          <Sofa className="size-6 text-muted-foreground" aria-hidden="true" />
          <Sofa className="size-6 text-muted-foreground" aria-hidden="true" />
        </Room>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-3">
        <ul className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          {STATUSES.map(({ label, dot }) => (
            <li key={label} className="flex items-center gap-1">
              <span className={`size-2 rounded-full ${dot}`} aria-hidden="true" /> {label}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          {ACTIONS.map(({ label, icon: Icon }) => (
            <button
              key={label}
              type="button"
              disabled
              title="준비 중"
              className="flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs text-muted-foreground disabled:cursor-not-allowed"
            >
              <Icon className="size-3.5" aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
      </footer>
    </main>
  );
}
