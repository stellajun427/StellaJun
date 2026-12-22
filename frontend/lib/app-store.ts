import { create } from "zustand";

type Theme = "dark" | "light";

export type SessionUser = {
  email: string;
  name: string | null;
  team: string | null;
  topic: string | null;
};

export const ADMIN_TEAM = "4팀";

export function loginLabel(user: SessionUser | null) {
  return user?.team === ADMIN_TEAM ? `${ADMIN_TEAM} 로그인` : "팀 로그인";
}

export function homePath(user: SessionUser | null) {
  return user?.team === ADMIN_TEAM ? "/admin" : "/";
}

type AppState = {
  loggedIn: boolean;
  setLoggedIn: (loggedIn: boolean) => void;
  user: SessionUser | null;
  setUser: (user: SessionUser | null) => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
};

export const useAppStore = create<AppState>((set) => ({
  loggedIn: false,
  setLoggedIn: (loggedIn) => set(loggedIn ? { loggedIn } : { loggedIn, user: null }),
  user: null,
  setUser: (user) => set({ user }),
  theme: "dark",
  setTheme: (theme) => set({ theme }),
}));
