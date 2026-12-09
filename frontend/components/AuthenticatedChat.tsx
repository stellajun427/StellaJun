"use client";

import { Chat } from "../Chat";
import { useAppStore } from "../lib/app-store";

export function AuthenticatedChat() {
  const loggedIn = useAppStore((state) => state.loggedIn);
  return loggedIn ? <Chat /> : null;
}
