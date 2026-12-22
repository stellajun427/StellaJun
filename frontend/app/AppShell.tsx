"use client";

import { type ReactNode, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Navigation } from "../Navigation";
import { useAppStore } from "../lib/app-store";

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { loggedIn, setLoggedIn, user, theme, setTheme } = useAppStore();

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
        onLogout={() => setLoggedIn(false)}
        onToggleTheme={toggleTheme}
      />
      {children}
    </div>
  );
}
