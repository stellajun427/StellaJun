"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/api";
import { ADMIN_TEAM, WORKSHOP_PATH, homePath, toSessionUser, useAppStore, type LoginResponse } from "@/lib/app-store";

// /admin 아래는 관리자만 볼 수 있습니다. 라운지(/admin/workshop)는 4팀도 들어올 수 있습니다.
export function AdminGuard({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const user = useAppStore((state) => state.user);
  const setUser = useAppStore((state) => state.setUser);
  const setLoggedIn = useAppStore((state) => state.setLoggedIn);
  const [restoreTried, setRestoreTried] = useState(false);

  const allowed = user?.isAdmin === true || (path.startsWith(WORKSHOP_PATH) && user?.team === ADMIN_TEAM);

  useEffect(() => {
    if (allowed) return;
    if (user || restoreTried) {
      router.replace(user ? homePath(user) : "/login");
      return;
    }
    // 새로고침으로 로그인 상태가 비었으면 Google 로그인 쿠키로 다시 확인합니다.
    let cancelled = false;
    api<LoginResponse>("/auth/google/me")
      .then((data) => {
        if (cancelled) return;
        if (data?.ok && data.user?.email) {
          setUser(toSessionUser(data.user));
          setLoggedIn(true);
        } else {
          setRestoreTried(true);
        }
      })
      .catch(() => {
        if (!cancelled) setRestoreTried(true);
      });
    return () => {
      cancelled = true;
    };
  }, [allowed, user, restoreTried, router, setUser, setLoggedIn]);

  if (!allowed) {
    return <main className="flex flex-1 items-center justify-center text-sm text-muted-foreground">권한을 확인하는 중입니다…</main>;
  }
  return children;
}
