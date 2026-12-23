"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Sofa, UserRound, X } from "lucide-react";
import { api } from "@/api";
import { ADMIN_TEAM as MY_TEAM, WORKSHOP_PATH } from "@/lib/app-store";
import { AdminBackLink } from "./workshop/AdminBackLink";

type Point = { x: number; y: number };
type StarAgent = { name: string; role: string; description: string };
type BoardStar = StarAgent & { home: Point; kind: "member" | "tool"; href?: string };
export type StarBoardMode = "lounge" | "admin";

// 납작한 마름모 꼭짓점에 놓이는 네 별입니다. 위쪽 꼭짓점부터 시계 방향(위, 오른쪽, 아래, 왼쪽)입니다.
const STAR_AGENTS: StarAgent[] = [
  { name: "김준원", role: "퍼블리셔", description: "화면 마크업과 스타일을 맡습니다." },
  { name: "김현기", role: "아키텍트", description: "전체 구조와 설계를 맡습니다." },
  { name: "최승권", role: "디벨로퍼", description: "기능 구현을 맡습니다." },
  { name: "국경민", role: "DBA", description: "데이터베이스 설계와 관리를 맡습니다." },
];
const MEMBER_COUNT = STAR_AGENTS.length;

const WIDTH = 1000;
const HEIGHT = 620;
const CENTER = { x: 500, y: 315 };
const RHOMBUS = { rx: 235, ry: 128 }; // 가로가 더 긴 납작한 마름모
const CARD = { width: 206, height: 130, gap: 52 }; // 신분증 비율(약 1.6:1) 가로 카드
const POLL_MS = 10_000;
const RETURN_RATE = 1.1; // 놓은 별이 제자리로 돌아오는 속도 (작을수록 천천히)
const FLOAT = { x: 4, y: 6 }; // 둥실 떠 있는 움직임의 폭

const RHOMBUS_VERTICES: Point[] = [
  { x: CENTER.x, y: CENTER.y - RHOMBUS.ry },
  { x: CENTER.x + RHOMBUS.rx, y: CENTER.y },
  { x: CENTER.x, y: CENTER.y + RHOMBUS.ry },
  { x: CENTER.x - RHOMBUS.rx, y: CENTER.y },
];
const MEMBER_STARS: BoardStar[] = STAR_AGENTS.map((agent, index) => ({ ...agent, home: RHOMBUS_VERTICES[index], kind: "member" }));
// 관리실에만 있는 기능 에이전트 별 (항상 켜져 있고, 누르면 왼쪽 아래에 카드가 뜹니다)
const MAIL_STAR: BoardStar = {
  name: "메일 관리자",
  role: "운영",
  description: "메일 목록 확인 · 메일 쓰기",
  home: { x: 130, y: 110 },
  kind: "tool",
  href: "/admin/mail",
};
const BOARD_STARS: Record<StarBoardMode, BoardStar[]> = { lounge: MEMBER_STARS, admin: [...MEMBER_STARS, MAIL_STAR] };
const CLICK_SLOP = 5; // 이만큼 이상 움직이면 클릭이 아니라 드래그로 봅니다

// 고정 시드로 작은 별을 흩뿌려 서버·클라이언트 렌더 결과를 같게 유지합니다.
const DUST = (() => {
  let seed = 11;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 260 }, (_, index) => ({
    x: rand() * WIDTH,
    y: rand() * HEIGHT,
    r: rand() * 1.2 + 0.25,
    o: rand() * 0.6 + 0.25,
    twinkle: index % 7 === 0,
    delay: rand() * 4,
  }));
})();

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

// 네 갈래로 빛나는 별 모양
function sparklePath(x: number, y: number, size: number) {
  const k = size * 0.16;
  return `M ${x} ${y - size} Q ${x + k} ${y - k} ${x + size} ${y} Q ${x + k} ${y + k} ${x} ${y + size} Q ${x - k} ${y + k} ${x - size} ${y} Q ${x - k} ${y - k} ${x} ${y - size} Z`;
}

// 별 바깥쪽에 카드를 둡니다. 오른쪽 별은 오른쪽, 왼쪽 별은 왼쪽, 위쪽 별은 오른쪽.
// 카드 방향은 별의 원래 자리 기준으로 정해, 끌어도 카드가 좌우로 뒤집히지 않게 합니다.
function cardPosition(home: Point, star: Point) {
  const toRight = home.x >= CENTER.x - 1;
  const x = toRight ? star.x + CARD.gap : star.x - CARD.gap - CARD.width;
  const y = Math.min(Math.max(star.y - CARD.height / 2, 8), HEIGHT - CARD.height - 8);
  return { x, y };
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

// 별이 둥실 떠 있는 시간(초)과, 끌어서 옮긴 만큼의 위치 차이(offset)를 관리합니다.
// 놓으면 offset이 지수적으로 줄어 제자리로 천천히 돌아옵니다.
function useFloatingStars(homes: Point[], onClick: (index: number) => void) {
  const [seconds, setSeconds] = useState(0);
  const [offsets, setOffsets] = useState<Point[]>(() => homes.map(() => ({ x: 0, y: 0 })));
  const [dragging, setDragging] = useState<number | null>(null);
  const draggingRef = useRef<number | null>(null);
  const grabRef = useRef<Point>({ x: 0, y: 0 });
  const downRef = useRef<Point>({ x: 0, y: 0 });
  const movedRef = useRef(false);

  useEffect(() => {
    const floating = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const delta = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (floating) setSeconds((value) => value + delta);
      const keep = Math.exp(-delta * RETURN_RATE);
      setOffsets((previous) => {
        if (previous.every((offset, index) => index === draggingRef.current || (Math.abs(offset.x) < 0.05 && Math.abs(offset.y) < 0.05))) return previous;
        return previous.map((offset, index) => (index === draggingRef.current ? offset : { x: offset.x * keep, y: offset.y * keep }));
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const toSvgPoint = (event: PointerEvent<SVGElement>): Point | null => {
    const svg = event.currentTarget.ownerSVGElement;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return null;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return { x: clamp(point.x, 20, WIDTH - 20), y: clamp(point.y, 20, HEIGHT - 20) };
  };

  const dragHandlers = (index: number) => ({
    onPointerDown: (event: PointerEvent<SVGGElement>) => {
      const point = toSvgPoint(event);
      if (!point) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      downRef.current = point;
      movedRef.current = false;
      const home = homes[index];
      grabRef.current = { x: point.x - home.x - offsets[index].x, y: point.y - home.y - offsets[index].y };
      draggingRef.current = index;
      setDragging(index);
    },
    onPointerMove: (event: PointerEvent<SVGGElement>) => {
      if (draggingRef.current !== index) return;
      const point = toSvgPoint(event);
      if (!point) return;
      if (Math.hypot(point.x - downRef.current.x, point.y - downRef.current.y) > CLICK_SLOP) movedRef.current = true;
      const home = homes[index];
      const next = { x: point.x - home.x - grabRef.current.x, y: point.y - home.y - grabRef.current.y };
      setOffsets((previous) => previous.map((offset, i) => (i === index ? next : offset)));
    },
    onPointerUp: () => {
      if (draggingRef.current === index && !movedRef.current) onClick(index);
      draggingRef.current = null;
      setDragging(null);
    },
    onPointerCancel: () => {
      draggingRef.current = null;
      setDragging(null);
    },
  });

  const positions: Point[] = homes.map((home, index) => {
    const bob = dragging === index ? { x: 0, y: 0 } : { x: FLOAT.x * Math.sin(seconds * 0.7 + index * 1.7), y: FLOAT.y * Math.sin(seconds * 0.55 + index * 2.3) };
    return { x: home.x + offsets[index].x + bob.x, y: home.y + offsets[index].y + bob.y };
  });

  return { positions, dragging, dragHandlers };
}

// 주민등록증처럼 왼쪽에 정보, 오른쪽에 사진 칸이 있는 가로 카드
function AgentCard({ agent, label = `${MY_TEAM} 에이전트 등록증` }: { agent: StarAgent; label?: string }) {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-lg border border-white/25 bg-slate-950/85 text-white shadow-[0_0_16px_rgba(191,219,254,0.25)] backdrop-blur-sm animate-in fade-in zoom-in-90 duration-500">
      <div className="flex items-center justify-between bg-sky-900/60 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-sky-100">
        <span>{label}</span>
        <span className="text-sky-300">{agent.role}</span>
      </div>
      <div className="flex flex-1 gap-2.5 p-2.5">
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="text-base leading-tight font-bold">{agent.name}</p>
          <p className="mt-0.5 text-xs text-sky-200">{agent.role}</p>
          <p className="mt-auto text-[10.5px] leading-snug text-white/60">{agent.description}</p>
        </div>
        <div className="grid w-[62px] shrink-0 place-items-center rounded border border-dashed border-white/25 bg-white/5 text-white/60">
          <UserRound className="size-9" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

// 라운지(4팀)와 관리실(관리자)이 함께 쓰는 별자리 화면입니다.
// 팀원 별은 접속하면 켜지고 옆에 카드가 뜹니다. 관리실에는 메일 관리자 별이 하나 더 있습니다.
export function StarBoard({ mode }: { mode: StarBoardMode }) {
  const stars = BOARD_STARS[mode];
  const online = useOnlineMembers();
  const isOn = stars.map((star) => star.kind === "tool" || online.includes(star.name));
  const onlineCount = stars.filter((star, index) => star.kind === "member" && isOn[index]).length;
  const [picked, setPicked] = useState<BoardStar | null>(null);
  const { positions, dragging, dragHandlers } = useFloatingStars(
    stars.map((star) => star.home),
    (index) => {
      const star = stars[index];
      if (star.kind === "tool") setPicked((current) => (current?.name === star.name ? null : star));
    },
  );

  // 접속한 팀원 별끼리 마름모 테두리만 잇습니다 (이웃한 꼭짓점끼리만, 안쪽을 가로지르는 선은 없음).
  const memberCount = MEMBER_STARS.length;
  const edges = MEMBER_STARS.map((_, index) => {
    const next = (index + 1) % memberCount;
    return { from: positions[index], to: positions[next], on: isOn[index] && isOn[next] };
  });

  return (
    <main className="relative h-[calc(100dvh-3.5rem)] min-h-[560px] w-full overflow-hidden bg-[#02040c] text-white">
      {/* 푸르스름한 우주와 작은 별 */}
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <radialGradient id="workshop-sky" cx="50%" cy="48%" r="75%">
            <stop offset="0%" stopColor="#1e40af" stopOpacity={0.28} />
            <stop offset="45%" stopColor="#172554" stopOpacity={0.2} />
            <stop offset="100%" stopColor="#02040c" stopOpacity={0} />
          </radialGradient>
        </defs>
        <rect width={WIDTH} height={HEIGHT} fill="url(#workshop-sky)" />
        {DUST.map((dot, index) => (
          <circle
            key={index}
            cx={dot.x}
            cy={dot.y}
            r={dot.r}
            fill="white"
            fillOpacity={dot.o}
            className={dot.twinkle ? "motion-safe:animate-pulse" : undefined}
            style={dot.twinkle ? { animationDelay: `${dot.delay}s` } : undefined}
          />
        ))}
      </svg>

      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="absolute inset-0 h-full w-full" role="group" aria-label={`${mode === "admin" ? "관리실" : `${MY_TEAM} 라운지`}: ${onlineCount}명 접속`}>
        <defs>
          <radialGradient id="star-glow">
            <stop offset="0%" stopColor="white" stopOpacity={0.85} />
            <stop offset="35%" stopColor="#bfdbfe" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#bfdbfe" stopOpacity={0} />
          </radialGradient>
          <radialGradient id="tool-glow">
            <stop offset="0%" stopColor="#fef3c7" stopOpacity={0.85} />
            <stop offset="35%" stopColor="#fcd34d" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#fcd34d" stopOpacity={0} />
          </radialGradient>
        </defs>

        {edges.map(({ from, to, on }, index) =>
          on ? (
            <line key={index} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="white" strokeOpacity={0.85} strokeWidth={2} className="pointer-events-none animate-in fade-in duration-700" />
          ) : null,
        )}

        {stars.map((star, index) => {
          const { x, y } = positions[index];
          const on = isOn[index];
          const tool = star.kind === "tool";
          return (
            <g
              key={star.name}
              {...dragHandlers(index)}
              className={dragging === index ? "cursor-grabbing" : tool ? "cursor-pointer" : "cursor-grab"}
              style={{ touchAction: "none" }}
              role={tool ? "button" : undefined}
              aria-label={tool ? `${star.name} 카드 열기` : `${star.name} 별 (끌어서 옮길 수 있음)`}
            >
              <circle cx={x} cy={y} r={40} fill="transparent" />
              {on && <circle cx={x} cy={y} r={58} fill={tool ? "url(#tool-glow)" : "url(#star-glow)"} className="animate-in fade-in duration-700" />}
              <path d={sparklePath(x, y, on ? 30 : 24)} fill={tool ? "#fde68a" : on ? "white" : "#6b7280"} fillOpacity={on ? 1 : 0.75} className="transition-[fill,fill-opacity] duration-700" />
              <text x={x} y={y + 50} className="pointer-events-none select-none" textAnchor="middle" fontSize={14} fontWeight={600} fill={on ? "white" : "#9ca3af"}>
                {star.name}
              </text>
              <text x={x} y={y + 67} className="pointer-events-none select-none" textAnchor="middle" fontSize={11} fill={on ? "#dbeafe" : "#6b7280"}>
                {tool ? "눌러서 열기" : on ? star.role : "미접속"}
              </text>
            </g>
          );
        })}

        {stars.map((star, index) => {
          if (star.kind !== "member" || !isOn[index]) return null;
          const { x, y } = cardPosition(star.home, positions[index]);
          return (
            <foreignObject key={star.name} x={x} y={y} width={CARD.width} height={CARD.height} className="pointer-events-none overflow-visible">
              <AgentCard agent={star} />
            </foreignObject>
          );
        })}
      </svg>

      <div className="absolute top-4 left-4 flex items-center gap-2">
        <h1 className="text-lg font-bold tracking-tight">{mode === "admin" ? "관리실" : `${MY_TEAM} 라운지`}</h1>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-white/80">
          접속 {onlineCount} / {MEMBER_COUNT}
        </span>
      </div>
      <div className="absolute top-4 right-4">
        {mode === "admin" ? (
          <Link
            href={WORKSHOP_PATH}
            className="flex items-center gap-1 rounded-md border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs text-white hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <Sofa className="size-3.5" aria-hidden="true" /> 라운지로 이동
          </Link>
        ) : (
          <AdminBackLink />
        )}
      </div>

      {picked && (
        <div className="absolute bottom-4 left-4 w-[230px]">
          <div className="relative" style={{ height: CARD.height + 12 }}>
            <AgentCard agent={picked} label="에이전트 등록증" />
            <button
              type="button"
              onClick={() => setPicked(null)}
              aria-label="카드 닫기"
              className="absolute top-0.5 right-0.5 rounded p-0.5 text-white/70 hover:bg-white/10 hover:text-white"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
          {picked.href && (
            <Link
              href={picked.href}
              className="mt-2 block rounded-md border border-white/20 bg-white/10 px-3 py-1.5 text-center text-xs font-medium hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {picked.name} 열기
            </Link>
          )}
        </div>
      )}
    </main>
  );
}
