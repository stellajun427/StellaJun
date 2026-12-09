import { create } from "zustand";

type Theme = "dark" | "light";

type AppState = {
  loggedIn: boolean;
  setLoggedIn: (loggedIn: boolean) => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
};

export const useAppStore = create<AppState>((set) => ({
  loggedIn: false,
  setLoggedIn: (loggedIn) => set({ loggedIn }),
  theme: "dark",
  setTheme: (theme) => set({ theme }),
}));
