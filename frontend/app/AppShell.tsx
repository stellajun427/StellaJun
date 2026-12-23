"use client";

import { type ReactNode, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Navigation } from "../Navigation";
import { api } from "../api";
import { useAppStore } from "../lib/app-store";

const HEARTBEAT_MS = 25_000; // 백엔드 PRESENCE_TTL(60초)보다 짧게

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { loggedIn, setLoggedIn, user, theme, setTheme, presenceToken, setPresenceToken } = useAppStore();

  // 로그인해 있는 동안 접속 신호를 보냅니다. 백엔드가 토큰을 모르면(서버 재시작 등) 신호를 멈춥니다.
  useEffect(() => {
    if (!presenceToken) return;
    const beat = () => {
      api("/presence/heartbeat", { token: presenceToken }).catch(() => setPresenceToken(null));
    };
    const timer = window.setInterval(beat, HEARTBEAT_MS);
    return () => window.clearInterval(timer);
  }, [presenceToken, setPresenceToken]);

  function logout() {
    if (presenceToken) api("/presence/leave", { token: presenceToken }).catch(() => undefined);
    api("/auth/logout", {}).catch(() => undefined);
    setLoggedIn(false);
  }

  useEffect(() => {
    try {
      if (window.localStorage.getItem("theme") === "light") {
        document.documentElement.classList.remove("dark");
        setTheme("light");
      }
    } catch {
      // Keep the default theme when storage is unavailable.
    }
  }, [setTheme]);

  function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    setTheme(nextTheme);
    try {
      window.localStorage.setItem("theme", nextTheme);
    } catch {
      // Keep the selected theme for this session.
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background font-sans">
      <Navigation
        currentPath={path}
        loggedIn={loggedIn}
        user={user}
        theme={theme}
        onLogout={logout}
        onToggleTheme={toggleTheme}
      />
      {children}
    </div>
  );
}
