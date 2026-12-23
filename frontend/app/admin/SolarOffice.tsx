"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ArrowLeft, Hammer, UserRound, X } from "lucide-react";
import { MY_TEAM, TEAMS, type Agent } from "./agents";

type Picked = Agent & { team: string };
type Point = { x: number; y: number };
type Body = { id: string; agent: Picked; orbit: number; phase: number; size: number; colors: [string, string] };

const WIDTH = 1000;
const HEIGHT = 560;
const CENTER: Point = { x: 500, y: 270 };
const TILT = 0.5; // 궤도면을 비스듬히 내려다보는 비율 (작을수록 눕습니다)
const ORBITS = [125, 195, 270, 355, 450];
const INNER_PERIOD = 240; // 가장 안쪽 궤도 한 바퀴(초). 바깥일수록 더 느립니다.
const TEAM_CENTER: Point = { x: 500, y: 255 };
const MOON_ORBIT = 300;
const MOON_TILT = 0.45;
const MOON_PERIOD = 360;
const ZOOM_IN_MS = 800; // 팀 행성으로 다가가는 시간
const ZOOM_OUT_MS = 450;

const PALETTE: [string, string][] = [
  ["#c7d2fe", "#4338ca"],
  ["#bae6fd", "#0369a1"],
  ["#bbf7d0", "#15803d"],
  ["#fde68a", "#b45309"],
  ["#fbcfe8", "#be185d"],
  ["#e9d5ff", "#7e22ce"],
  ["#fecaca", "#b91c1c"],
  ["#d9f99d", "#4d7c0f"],
  ["#e5e7eb", "#4b5563"],
];

// 고정 시드로 별을 만들어 서버·클라이언트 렌더 결과를 같게 유지합니다.
const STARS = (() => {
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 220 }, () => ({ x: rand() * WIDTH, y: rand() * HEIGHT, r: rand() * 1.1 + 0.2, o: rand() * 0.6 + 0.2 }));
})();

const MOONS: Picked[] = (TEAMS.find(({ team }) => team === MY_TEAM)?.agents ?? []).map((agent) => ({ ...agent, team: MY_TEAM }));

// 내 팀 행성과 다른 에이전트 행성을 궤도에 배치합니다.
const JUPITER_ORBIT = 3;
const JUPITER_PHASE = JUPITER_ORBIT * 1.3;
const BODIES: Body[] = (() => {
  const others = TEAMS.filter(({ team }) => team !== MY_TEAM).flatMap(({ team, agents }) => agents.map((agent) => ({ ...agent, team })));
  const perOrbit: Picked[][] = ORBITS.map(() => []);
  others.forEach((agent, index) => {
    perOrbit[index === 0 ? 0 : 1 + ((index - 1) % (ORBITS.length - 1))].push(agent);
  });
  return perOrbit
    .flatMap((agents, orbit) => {
      const extra = orbit === JUPITER_ORBIT ? 1 : 0;
      return agents.map((agent, slot) => ({
        agent,
        orbit,
        phase: orbit * 1.3 + ((slot + extra) * 2 * Math.PI) / (agents.length + extra),
        size: 10 + orbit,
        colors: PALETTE[others.indexOf(agent) % PALETTE.length],
      }));
    })
    .map((body, index) => ({ ...body, id: `planet-${index}` }));
})();

const keyOf = (agent: Agent) => agent.name ?? agent.role;

function angleAt(seconds: number, radius: number, phase: number, basePeriod = INNER_PERIOD, baseRadius = ORBITS[0]) {
  return phase + (seconds / (basePeriod * Math.pow(radius / baseRadius, 1.5))) * 2 * Math.PI;
}

// 원근: 앞(아래쪽)일수록 크고 밝게, 뒤(위쪽)일수록 작고 어둡게 그립니다.
function place(angle: number, radius: number, center: Point, tilt: number) {
  const depth = Math.sin(angle);
  const near = (depth + 1) / 2;
  return { x: center.x + radius * Math.cos(angle), y: center.y + radius * tilt * depth, depth, scale: 0.7 + 0.45 * near, light: 0.55 + 0.45 * near };
}

// 빛이 오는 쪽(항성)의 반대편을 어둡게 칠하기 위한 회전 각도
const shadeAngle = (from: Point, to: Point) => (Math.atan2(from.y - to.y, from.x - to.x) * 180) / Math.PI;

function useOrbitClock(paused: boolean) {
  const [seconds, setSeconds] = useState(0);
  const pausedRef = useRef(paused);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const delta = (now - last) / 1000;
      last = now;
      if (!pausedRef.current) setSeconds((value) => value + delta);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  return seconds;
}

function activate(handler: () => void) {
  return (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handler();
    }
  };
}

// 궤도를 뒤쪽 반(항성 뒤)과 앞쪽 반으로 나눠 그려 입체감을 줍니다.
function OrbitArc({ radius, center, tilt, half }: { radius: number; center: Point; tilt: number; half: "back" | "front" }) {
  const ry = radius * tilt;
  const d =
    half === "back"
      ? `M ${center.x - radius} ${center.y} A ${radius} ${ry} 0 0 1 ${center.x + radius} ${center.y}`
      : `M ${center.x + radius} ${center.y} A ${radius} ${ry} 0 0 1 ${center.x - radius} ${center.y}`;
  return <path d={d} fill="none" stroke="white" strokeOpacity={half === "back" ? 0.14 : 0.38} strokeWidth={half === "back" ? 0.8 : 1.3} />;
}

type BodyProps = {
  gradient: string;
  x: number;
  y: number;
  r: number;
  light: number;
  shade: number;
  label: string;
  sub?: string;
  selected: boolean;
  onSelect: () => void;
  onHover: (hovering: boolean) => void;
};

function Sphere({ gradient, x, y, r, light, shade, label, sub, selected, onSelect, onHover }: BodyProps) {
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={sub ? `${label} (${sub})` : label}
      aria-pressed={selected}
      className="cursor-pointer outline-none [&:focus-visible_.focus-ring]:opacity-100"
      opacity={light}
      onClick={onSelect}
      onKeyDown={activate(onSelect)}
      onPointerEnter={() => onHover(true)}
      onPointerLeave={() => onHover(false)}
    >
      <circle cx={x} cy={y} r={r + 14} fill="transparent" />
      <ellipse cx={x} cy={y + r * 1.25} rx={r * 0.9} ry={r * 0.22} fill="black" fillOpacity={0.35} />
      <circle className="focus-ring opacity-0" cx={x} cy={y} r={r + 6} fill="none" stroke="#fbbf24" strokeWidth={1.5} />
      {selected && <circle cx={x} cy={y} r={r + 6} fill="none" stroke="white" strokeWidth={1.5} strokeDasharray="3 3" />}
      <circle cx={x} cy={y} r={r} fill={`url(#${gradient})`} />
      <circle cx={x} cy={y} r={r} fill="url(#shade)" transform={`rotate(${shade} ${x} ${y})`} />
      <circle cx={x} cy={y} r={r} fill="url(#rim)" />
      <text x={x} y={y + r + 16} textAnchor="middle" fill="white" fillOpacity={0.9} fontSize={11 + r * 0.12}>
        {label}
      </text>
      {sub && (
        <text x={x} y={y + r + 30} textAnchor="middle" fill="white" fillOpacity={0.55} fontSize={10}>
          {sub}
        </text>
      )}
    </g>
  );
}

function Defs() {
  return (
    <defs>
      <radialGradient id="sun" cx="42%" cy="38%" r="62%">
        <stop offset="0%" stopColor="#fffbe0" />
        <stop offset="35%" stopColor="#fdba5c" />
        <stop offset="75%" stopColor="#ea580c" />
        <stop offset="100%" stopColor="#9a3412" />
      </radialGradient>
      <radialGradient id="sun-glow">
        <stop offset="0%" stopColor="#fb923c" stopOpacity={0.6} />
        <stop offset="40%" stopColor="#fb923c" stopOpacity={0.18} />
        <stop offset="100%" stopColor="#fb923c" stopOpacity={0} />
      </radialGradient>
      {/* 빛 반대쪽 그림자: 원을 회전시켜 항성 반대 방향을 어둡게 합니다 */}
      <linearGradient id="shade" x1="0" y1="0.5" x2="1" y2="0.5">
        <stop offset="0%" stopColor="black" stopOpacity={0} />
        <stop offset="45%" stopColor="black" stopOpacity={0.15} />
        <stop offset="100%" stopColor="black" stopOpacity={0.85} />
      </linearGradient>
      <radialGradient id="rim">
        <stop offset="80%" stopColor="black" stopOpacity={0} />
        <stop offset="100%" stopColor="black" stopOpacity={0.35} />
      </radialGradient>
      <linearGradient id="planet-jupiter" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fde4c4" />
        <stop offset="18%" stopColor="#d6a06a" />
        <stop offset="32%" stopColor="#f3d2a8" />
        <stop offset="47%" stopColor="#b9733f" />
        <stop offset="62%" stopColor="#efc89a" />
        <stop offset="80%" stopColor="#c98552" />
        <stop offset="100%" stopColor="#8a4b25" />
      </linearGradient>
      {BODIES.map((body) => (
        <radialGradient key={body.id} id={body.id} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor={body.colors[0]} />
          <stop offset="100%" stopColor={body.colors[1]} />
        </radialGradient>
      ))}
      {PALETTE.map(([light, dark], index) => (
        <radialGradient key={dark} id={`moon-${index}`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor={light} />
          <stop offset="100%" stopColor={dark} />
        </radialGradient>
      ))}
    </defs>
  );
}

function Stars() {
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id="nebula" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#1e1b4b" stopOpacity={0.55} />
          <stop offset="100%" stopColor="#05060b" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={WIDTH} height={HEIGHT} fill="url(#nebula)" />
      {STARS.map((star, index) => (
        <circle key={index} cx={star.x} cy={star.y} r={star.r} fill="white" fillOpacity={star.o} />
      ))}
    </svg>
  );
}

// 카드 전체가 에이전트 페이지 링크입니다. 페이지가 없는 에이전트는 "준비 중"으로 보입니다.
function AgentCard({ picked, onClose }: { picked: Picked; onClose: () => void }) {
  const { name, role, duty, href, team } = picked;
  return (
    <div
      className={`absolute bottom-4 left-4 w-60 rounded-xl border bg-card p-3 text-card-foreground shadow-lg animate-in fade-in slide-in-from-bottom-2 sm:w-64 ${href ? "transition-colors hover:border-foreground/40" : ""}`}
    >
      <button type="button" onClick={onClose} aria-label="카드 닫기" className="absolute top-2 right-2 z-10 rounded-md p-1 text-muted-foreground hover:bg-muted">
        <X className="size-4" aria-hidden="true" />
      </button>
      <div className="grid aspect-[4/3] w-full place-items-center rounded-lg border border-dashed bg-muted text-muted-foreground">
        <UserRound className="size-1/4" aria-hidden="true" />
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{team}</p>
      <div className="flex items-center justify-between gap-2">
        <p className="font-medium">
          {href ? (
            <Link href={href} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring">
              {name ?? role}
            </Link>
          ) : (
            name ?? role
          )}
        </p>
        <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{href ? "사용 가능" : "준비 중"}</span>
      </div>
      {name && <p className="mt-1 text-sm">{role}</p>}
      <p className="mt-1 text-xs text-muted-foreground">{duty}</p>
    </div>
  );
}

type Drawable = { key: string; depth: number; node: ReactNode };
const byDepth = (items: Drawable[]) => {
  const sorted = [...items].sort((a, b) => a.depth - b.depth);
  return { behind: sorted.filter(({ depth }) => depth < 0), front: sorted.filter(({ depth }) => depth >= 0) };
};

export function SolarOffice() {
  const [view, setView] = useState<"system" | "team">("system");
  const [zooming, setZooming] = useState<"in" | "out" | null>(null);
  const [entered, setEntered] = useState(false); // 한 번이라도 팀 화면에 다녀왔는지 (돌아올 때 줌아웃 연출용)
  const systemRef = useRef<SVGSVGElement>(null);
  const timerRef = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [hovering, setHovering] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState("50% 50%");
  const seconds = useOrbitClock(hovering);

  const isPicked = (agent: Agent) => picked !== null && keyOf(picked) === keyOf(agent);
  const select = (agent: Picked) => setPicked((current) => (current && keyOf(current) === keyOf(agent) ? null : agent));
  const jupiter = place(angleAt(seconds, ORBITS[JUPITER_ORBIT], JUPITER_PHASE), ORBITS[JUPITER_ORBIT], CENTER, TILT);

  // 화면 비율과 viewBox 비율이 달라도 행성이 있는 실제 픽셀 위치로 확대합니다.
  const pixelOf = (point: Point) => {
    const svg = systemRef.current;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return "50% 50%";
    const rect = svg.getBoundingClientRect();
    return `${matrix.a * point.x + matrix.e - rect.left}px ${matrix.d * point.y + matrix.f - rect.top}px`;
  };
  const openTeam = () => {
    if (zooming) return;
    setZoomOrigin(pixelOf(jupiter));
    setHovering(false);
    setPicked(null);
    setZooming("in");
    timerRef.current = window.setTimeout(() => {
      setView("team");
      setEntered(true);
      setZooming(null);
    }, ZOOM_IN_MS);
  };
  const backToSystem = () => {
    if (zooming) return;
    setHovering(false);
    setPicked(null);
    setZooming("out");
    timerRef.current = window.setTimeout(() => {
      setView("system");
      setZooming(null);
    }, ZOOM_OUT_MS);
  };

  const systemBodies = byDepth([
    ...BODIES.map((body) => {
      const spot = place(angleAt(seconds, ORBITS[body.orbit], body.phase), ORBITS[body.orbit], CENTER, TILT);
      return {
        key: body.id,
        depth: spot.depth,
        node: (
          <Sphere
            key={body.id}
            gradient={body.id}
            x={spot.x}
            y={spot.y}
            r={body.size * spot.scale}
            light={spot.light}
            shade={shadeAngle(spot, CENTER)}
            label={keyOf(body.agent)}
            selected={isPicked(body.agent)}
            onSelect={() => select(body.agent)}
            onHover={setHovering}
          />
        ),
      };
    }),
    {
      key: MY_TEAM,
      depth: jupiter.depth,
      node: (
        <Sphere
          key={MY_TEAM}
          gradient="planet-jupiter"
          x={jupiter.x}
          y={jupiter.y}
          r={30 * jupiter.scale}
          light={jupiter.light}
          shade={shadeAngle(jupiter, CENTER)}
          label={`${MY_TEAM} 행성`}
          selected={false}
          onSelect={openTeam}
          onHover={setHovering}
        />
      ),
    },
  ]);

  const moonBodies = byDepth(
    MOONS.map((agent, index) => {
      const spot = place(angleAt(seconds, MOON_ORBIT, (index * 2 * Math.PI) / MOONS.length + 0.4, MOON_PERIOD, MOON_ORBIT), MOON_ORBIT, TEAM_CENTER, MOON_TILT);
      return {
        key: keyOf(agent),
        depth: spot.depth,
        node: (
          <Sphere
            key={keyOf(agent)}
            gradient={`moon-${index % PALETTE.length}`}
            x={spot.x}
            y={spot.y}
            r={18 * spot.scale}
            light={spot.light}
            shade={shadeAngle(spot, TEAM_CENTER)}
            label={keyOf(agent)}
            sub={agent.role}
            selected={isPicked(agent)}
            onSelect={() => select(agent)}
            onHover={setHovering}
          />
        ),
      };
    }),
  );

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#05060b] text-white">
      <Stars />
      {view === "system" ? (
        <svg
          key="system"
          ref={systemRef}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className={`absolute inset-0 h-full w-full ${entered ? "animate-in fade-in zoom-in-[4] duration-700" : "animate-in fade-in duration-500"} ${zooming === "in" ? "pointer-events-none" : ""}`}
          style={{
            transformOrigin: zoomOrigin,
            transition: `transform ${ZOOM_IN_MS}ms cubic-bezier(0.6, 0, 0.9, 0.4), opacity ${ZOOM_IN_MS}ms ease-in`,
            ...(zooming === "in" ? { transform: "scale(7)", opacity: 0 } : {}),
          }}
          role="group"
          aria-label="에이전트 천체도"
        >
          <Defs />
          {ORBITS.map((radius) => (
            <OrbitArc key={radius} radius={radius} center={CENTER} tilt={TILT} half="back" />
          ))}
          {systemBodies.behind.map(({ node }) => node)}
          <g aria-hidden="true">
            <circle cx={CENTER.x} cy={CENTER.y} r={110} fill="url(#sun-glow)" />
            <circle cx={CENTER.x} cy={CENTER.y} r={44} fill="url(#sun)" />
          </g>
          {ORBITS.map((radius) => (
            <OrbitArc key={radius} radius={radius} center={CENTER} tilt={TILT} half="front" />
          ))}
          {systemBodies.front.map(({ node }) => node)}
        </svg>
      ) : (
        <svg
          key="team"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className={`absolute inset-0 h-full w-full animate-in fade-in zoom-in-[0.35] duration-700 ease-out ${zooming === "out" ? "pointer-events-none" : ""}`}
          style={{
            transition: `transform ${ZOOM_OUT_MS}ms ease-in, opacity ${ZOOM_OUT_MS}ms ease-in`,
            ...(zooming === "out" ? { transform: "scale(0.3)", opacity: 0 } : {}),
          }}
          role="group"
          aria-label={`${MY_TEAM} 행성과 팀원 위성`}
        >
          <Defs />
          <OrbitArc radius={MOON_ORBIT} center={TEAM_CENTER} tilt={MOON_TILT} half="back" />
          {moonBodies.behind.map(({ node }) => node)}
          <g aria-hidden="true">
            <circle cx={TEAM_CENTER.x} cy={TEAM_CENTER.y} r={100} fill="url(#sun-glow)" opacity={0.35} />
            <circle cx={TEAM_CENTER.x} cy={TEAM_CENTER.y} r={78} fill="url(#planet-jupiter)" />
            <ellipse cx={TEAM_CENTER.x + 24} cy={TEAM_CENTER.y + 20} rx={13} ry={7} fill="#a3442a" fillOpacity={0.8} />
            <circle cx={TEAM_CENTER.x} cy={TEAM_CENTER.y} r={78} fill="url(#shade)" transform={`rotate(35 ${TEAM_CENTER.x} ${TEAM_CENTER.y})`} />
            <circle cx={TEAM_CENTER.x} cy={TEAM_CENTER.y} r={78} fill="url(#rim)" />
            <text x={TEAM_CENTER.x} y={TEAM_CENTER.y + 108} textAnchor="middle" fill="white" fillOpacity={0.9} fontSize={15} fontWeight={600}>
              {MY_TEAM} 행성
            </text>
          </g>
          <OrbitArc radius={MOON_ORBIT} center={TEAM_CENTER} tilt={MOON_TILT} half="front" />
          {moonBodies.front.map(({ node }) => node)}
        </svg>
      )}

      {view === "team" && (
        <button type="button" onClick={backToSystem} className="absolute top-4 left-4 flex items-center gap-1 rounded-md border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs hover:bg-white/20">
          <ArrowLeft className="size-3.5" aria-hidden="true" /> 전체 천체도
        </button>
      )}
      <Link
        href="/admin/workshop"
        className="absolute top-4 right-4 flex items-center gap-1 rounded-md border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <Hammer className="size-3.5" aria-hidden="true" /> 작업장으로 이동
      </Link>
      {picked && <AgentCard picked={picked} onClose={() => setPicked(null)} />}
    </div>
  );
}
