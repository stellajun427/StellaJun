import { create } from "zustand";

type Theme = "dark" | "light";

export type SessionUser = {
  email: string;
  name: string | null;
  team: string | null;
  topic: string | null;
  isAdmin: boolean; // 백엔드 ADMIN_EMAILS 기준 관리자 여부
};

// 백엔드(/login, /auth/google/me)가 돌려주는 사용자 필드
export type ApiUser = { email?: string; name?: string | null; team?: string | null; topic?: string | null; is_admin?: boolean };
export type LoginResponse = { ok?: boolean; user?: ApiUser; presence_token?: string };

export function toSessionUser(user: ApiUser): SessionUser {
  return { email: user.email ?? "", name: user.name ?? null, team: user.team ?? null, topic: user.topic ?? null, isAdmin: user.is_admin === true };
}

export const ADMIN_TEAM = "4팀";

export function loginLabel(user: SessionUser | null) {
  return user?.team === ADMIN_TEAM ? `${ADMIN_TEAM} 로그인` : "팀 로그인";
}

export const WORKSHOP_PATH = "/admin/workshop";

// 관리자는 천체도(/admin), 4팀은 작업장, 나머지는 홈으로 보냅니다.
export function homePath(user: SessionUser | null) {
  if (user?.isAdmin) return "/admin";
  return user?.team === ADMIN_TEAM ? WORKSHOP_PATH : "/";
}

type AppState = {
  loggedIn: boolean;
  setLoggedIn: (loggedIn: boolean) => void;
  user: SessionUser | null;
  setUser: (user: SessionUser | null) => void;
  presenceToken: string | null; // 작업장 접속 표시용 토큰 (백엔드 /login이 발급)
  setPresenceToken: (presenceToken: string | null) => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
};

export const useAppStore = create<AppState>((set) => ({
  loggedIn: false,
  setLoggedIn: (loggedIn) => set(loggedIn ? { loggedIn } : { loggedIn, user: null, presenceToken: null }),
  user: null,
  setUser: (user) => set({ user }),
  presenceToken: null,
  setPresenceToken: (presenceToken) => set({ presenceToken }),
  theme: "dark",
  setTheme: (theme) => set({ theme }),
}));
