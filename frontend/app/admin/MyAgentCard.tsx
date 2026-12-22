"use client";

import { useAppStore } from "@/lib/app-store";

export function MyAgentCard() {
  const user = useAppStore((state) => state.user);
  if (!user?.name) return null;

  return (
    <section aria-labelledby="my-agent" className="mt-6 rounded-2xl border bg-card p-6">
      <p className="text-xs font-medium tracking-wide text-muted-foreground">내 에이전트 · {user.team ?? "팀"}</p>
      <h2 id="my-agent" className="mt-1 text-xl font-semibold">{user.name} 에이전트</h2>
      <p className="mt-2 text-sm text-muted-foreground">맡은 역할: {user.topic ?? "아직 정해지지 않았습니다"}</p>
    </section>
  );
}
