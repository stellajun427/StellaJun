"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { api } from "@/api";
import { MY_TEAM } from "../agents";
import { AdminBackLink } from "./AdminBackLink";

type Point = { x: number; y: number };
type StarAgent = { name: string; role: string; description: string; tracked: boolean };

// 정오각형 꼭짓점에 놓이는 다섯 별입니다. 위쪽 꼭짓점부터 시계 방향입니다.
// 강사 별은 접속 기록 대상이 아니라 항상 회색입니다.
const STAR_AGENTS: StarAgent[] = [
  { name: "김준원", role: "퍼블리셔", description: "화면 마크업과 스타일을 맡습니다.", tracked: true },
  { name: "김현기", role: "아키텍트", description: "전체 구조와 설계를 맡습니다.", tracked: true },
  { name: "최승권", role: "디벨로퍼", description: "기능 구현을 맡습니다.", tracked: true },
  { name: "국경민", role: "DBA", description: "데이터베이스 설계와 관리를 맡습니다.", tracked: true },
  { name: "강사", role: "강사", description: "팀 작업을 돕고 검토합니다.", tracked: false },
];
const MEMBER_COUNT = STAR_AGENTS.filter(({ tracked }) => tracked).length;

const WIDTH = 1000;
const HEIGHT = 620;
const CENTER = { x: 500, y: 330 };
const RADIUS = 215;
const CARD = { width: 150, height: 214, gap: 34 };
const POLL_MS = 10_000;
const RETURN_RATE = 1.1; // 놓은 별이 제자리로 돌아오는 속도 (작을수록 천천히)
const FLOAT = { x: 4, y: 6 }; // 둥실 떠 있는 움직임의 폭

const VERTICES = STAR_AGENTS.map((_, index) => {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / STAR_AGENTS.length;
  return { x: CENTER.x + RADIUS * Math.cos(angle), y: CENTER.y + RADIUS * Math.sin(angle) };
});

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
const ZERO_OFFSETS: Point[] = STAR_AGENTS.map(() => ({ x: 0, y: 0 }));

// 별이 둥실 떠 있는 시간(초)과, 끌어서 옮긴 만큼의 위치 차이(offset)를 관리합니다.
// 놓으면 offset이 지수적으로 줄어 제자리로 천천히 돌아옵니다.
function useFloatingStars() {
  const [seconds, setSeconds] = useState(0);
  const [offsets, setOffsets] = useState<Point[]>(ZERO_OFFSETS);
  const [dragging, setDragging] = useState<number | null>(null);
  const draggingRef = useRef<number | null>(null);
  const grabRef = useRef<Point>({ x: 0, y: 0 });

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
      const home = VERTICES[index];
      grabRef.current = { x: point.x - home.x - offsets[index].x, y: point.y - home.y - offsets[index].y };
      draggingRef.current = index;
      setDragging(index);
    },
    onPointerMove: (event: PointerEvent<SVGGElement>) => {
      if (draggingRef.current !== index) return;
      const point = toSvgPoint(event);
      if (!point) return;
      const home = VERTICES[index];
      const next = { x: point.x - home.x - grabRef.current.x, y: point.y - home.y - grabRef.current.y };
      setOffsets((previous) => previous.map((offset, i) => (i === index ? next : offset)));
    },
    onPointerUp: () => {
      draggingRef.current = null;
      setDragging(null);
    },
    onPointerCancel: () => {
      draggingRef.current = null;
      setDragging(null);
    },
  });

  const positions: Point[] = VERTICES.map((home, index) => {
    const bob = dragging === index ? { x: 0, y: 0 } : { x: FLOAT.x * Math.sin(seconds * 0.7 + index * 1.7), y: FLOAT.y * Math.sin(seconds * 0.55 + index * 2.3) };
    return { x: home.x + offsets[index].x + bob.x, y: home.y + offsets[index].y + bob.y };
  });

  return { positions, dragging, dragHandlers };
}

function AgentCard({ agent, number }: { agent: StarAgent; number: number }) {
  return (
    <div className="relative h-full w-full animate-in fade-in zoom-in-75 duration-500">
      <div className="flex h-full flex-col rounded-[10px] border-[3px] border-amber-950/70 bg-gradient-to-b from-amber-500 to-amber-700 p-[5px] shadow-[0_0_18px_rgba(255,255,255,0.35)]">
        {/* 제목 리본 */}
        <div className="relative z-10 mx-[-8px] rounded-sm border-2 border-slate-500 bg-gradient-to-b from-slate-100 to-slate-300 py-[2px] text-center text-[13px] font-extrabold text-emerald-700 shadow">
          {agent.name}
        </div>
        {/* 그림 칸 */}
        <div className="relative mt-[-4px] h-[78px] overflow-hidden rounded-sm border-2 border-slate-400 bg-gradient-to-br from-indigo-950 via-blue-800 to-blue-950">
          <svg viewBox="0 0 100 60" className="h-full w-full" aria-hidden="true">
            <path d={sparklePath(38, 32, 22)} fill="white" />
            <path d={sparklePath(62, 26, 12)} fill="#bae6fd" />
            {[
              [12, 12],
              [84, 14],
              [80, 46],
              [18, 48],
              [52, 52],
            ].map(([cx, cy]) => (
              <path key={`${cx}-${cy}`} d={sparklePath(cx, cy, 2.6)} fill="#7dd3fc" />
            ))}
            <path d="M 70 4 Q 98 20 74 58" fill="none" stroke="white" strokeOpacity={0.75} strokeWidth={5} strokeLinecap="round" />
          </svg>
        </div>
        {/* 분류 탭 */}
        <div className="mx-auto mt-[-6px] rounded-sm border border-slate-500 bg-slate-300 px-2 text-[10px] font-semibold text-slate-700">{agent.role}</div>
        {/* 설명 칸 */}
        <div className="mt-1 flex flex-1 items-center justify-center rounded-sm bg-amber-900/85 px-2 text-center text-[10.5px] leading-snug text-amber-50">
          {agent.description}
        </div>
      </div>
      {/* 번호 배지 */}
      <div className="absolute -top-2.5 -left-2.5 grid size-7 place-items-center rounded-full border-2 border-amber-200 bg-gradient-to-b from-orange-400 to-red-600 text-xs font-bold text-white shadow">
        {number}
      </div>
    </div>
  );
}

export function Workshop() {
  const online = useOnlineMembers();
  const isOn = STAR_AGENTS.map(({ name, tracked }) => tracked && online.includes(name));
  const onlineCount = isOn.filter(Boolean).length;
  const { positions, dragging, dragHandlers } = useFloatingStars();

  // 접속한 별끼리 오각형 테두리만 잇습니다 (이웃한 꼭짓점끼리만, 안쪽을 가로지르는 선은 없음).
  const edges = positions.map((from, index) => ({ from, to: positions[(index + 1) % positions.length], on: isOn[index] && isOn[(index + 1) % positions.length] }));

  return (
    <main className="relative h-[calc(100dvh-3.5rem)] min-h-[560px] w-full overflow-hidden bg-[#050b1f] text-white">
      {/* 푸르스름한 우주와 작은 별 */}
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <radialGradient id="workshop-sky" cx="50%" cy="48%" r="75%">
            <stop offset="0%" stopColor="#1d4ed8" stopOpacity={0.55} />
            <stop offset="45%" stopColor="#1e3a8a" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#050b1f" stopOpacity={0} />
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

      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="absolute inset-0 h-full w-full" role="group" aria-label={`${MY_TEAM} 작업장: ${onlineCount}명 접속`}>
        <defs>
          <radialGradient id="star-glow">
            <stop offset="0%" stopColor="white" stopOpacity={0.85} />
            <stop offset="35%" stopColor="#bfdbfe" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#bfdbfe" stopOpacity={0} />
          </radialGradient>
        </defs>

        {edges.map(({ from, to, on }, index) =>
          on ? (
            <line key={index} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="white" strokeOpacity={0.85} strokeWidth={2} className="pointer-events-none animate-in fade-in duration-700" />
          ) : null,
        )}

        {STAR_AGENTS.map((agent, index) => {
          const { x, y } = positions[index];
          const on = isOn[index];
          return (
            <g
              key={agent.name}
              {...dragHandlers(index)}
              className={dragging === index ? "cursor-grabbing" : "cursor-grab"}
              style={{ touchAction: "none" }}
              aria-label={`${agent.name} 별 (끌어서 옮길 수 있음)`}
            >
              <circle cx={x} cy={y} r={40} fill="transparent" />
              {on && <circle cx={x} cy={y} r={58} fill="url(#star-glow)" className="animate-in fade-in duration-700" />}
              <path d={sparklePath(x, y, on ? 30 : 24)} fill={on ? "white" : "#6b7280"} fillOpacity={on ? 1 : 0.75} className="transition-[fill,fill-opacity] duration-700" />
              <text x={x} y={y + 50} className="pointer-events-none select-none" textAnchor="middle" fontSize={14} fontWeight={600} fill={on ? "white" : "#9ca3af"}>
                {agent.name}
              </text>
              <text x={x} y={y + 67} className="pointer-events-none select-none" textAnchor="middle" fontSize={11} fill={on ? "#dbeafe" : "#6b7280"}>
                {on ? agent.role : "미접속"}
              </text>
            </g>
          );
        })}

        {STAR_AGENTS.map((agent, index) => {
          if (!isOn[index]) return null;
          const { x, y } = cardPosition(VERTICES[index], positions[index]);
          return (
            <foreignObject key={agent.name} x={x} y={y} width={CARD.width} height={CARD.height} className="pointer-events-none overflow-visible">
              <AgentCard agent={agent} number={index + 1} />
            </foreignObject>
          );
        })}
      </svg>

      <div className="absolute top-4 left-4 flex items-center gap-2">
        <h1 className="text-lg font-bold tracking-tight">{MY_TEAM} 작업장</h1>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-white/80">
          접속 {onlineCount} / {MEMBER_COUNT}
        </span>
      </div>
      <div className="absolute top-4 right-4">
        <AdminBackLink />
      </div>
    </main>
  );
}
