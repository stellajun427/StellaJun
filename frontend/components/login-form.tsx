"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, apiBaseUrl } from "@/api";
import { homePath, useAppStore, type SessionUser } from "@/lib/app-store";

type LoginResponse = {
  ok?: boolean;
  user?: { email?: string; name?: string | null; team?: string | null; topic?: string | null };
};

function toSessionUser(user: NonNullable<LoginResponse["user"]>): SessionUser {
  return { email: user.email ?? "", name: user.name ?? null, team: user.team ?? null, topic: user.topic ?? null };
}

export function LoginForm() {
  const router = useRouter();
  const loggedIn = useAppStore((state) => state.loggedIn);
  const setLoggedIn = useAppStore((state) => state.setLoggedIn);
  const user = useAppStore((state) => state.user);
  const setUser = useAppStore((state) => state.setUser);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (loggedIn) router.replace(homePath(user));
  }, [loggedIn, user, router]);

  useEffect(() => {
    const result = new URLSearchParams(window.location.search).get("google");
    if (!result) return;
    window.history.replaceState(null, "", window.location.pathname);

    async function finishGoogleLogin() {
      try {
        if (result === "denied") throw new Error("Google 로그인은 허용된 계정만 사용할 수 있습니다.");
        if (result !== "success") throw new Error("Google 로그인에 실패했습니다.");
        const data = await api<LoginResponse>("/auth/google/me");
        if (!data?.ok || !data.user?.email) {
          throw new Error("로그인 응답이 올바르지 않습니다.");
        }
        setUser(toSessionUser(data.user));
        setLoggedIn(true);
      } catch (error) {
        setError(error instanceof Error ? error.message : "Google 로그인에 실패했습니다.");
      }
    }
    void finishGoogleLogin();
  }, [setLoggedIn, setUser]);

  function startGoogleLogin() {
    try {
      const origin = encodeURIComponent(window.location.origin);
      window.location.assign(new URL(`/auth/google?next_origin=${origin}`, apiBaseUrl()));
    } catch (error) {
      setError(error instanceof Error ? error.message : "Google 로그인을 시작하지 못했습니다.");
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    setError("");
    setPending(true);

    try {
      const data = await api<LoginResponse>("/login", {
        email: fields.get("email"),
        password: fields.get("password"),
      });
      if (!data?.ok || !data.user?.email) {
        throw new Error("로그인 응답이 올바르지 않습니다.");
      }
      setUser(toSessionUser(data.user));
      setLoggedIn(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "로그인에 실패했습니다.");
    } finally {
      setPending(false);
    }
  }

  if (loggedIn) return null;

  return (
    <main className="grid flex-1 place-items-center bg-muted/40 p-5 dark:bg-background">
      <Card className="w-full max-w-[380px] rounded-2xl">
        <CardHeader>
          <h1 className="text-2xl font-bold">내비서 로그인</h1>
          <CardDescription>등록된 이메일로 로그인하세요.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-3" onSubmit={submit}>
            <Label htmlFor="email">이메일</Label>
            <Input id="email" name="email" type="email" autoComplete="username" placeholder="example@email.com" required />
            <Label htmlFor="password">비밀번호</Label>
            <Input id="password" name="password" type="password" autoComplete="current-password" required />
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={pending}>
              {pending ? "로그인 중…" : "로그인"}
            </Button>
            <Button type="button" variant="outline" disabled={pending} onClick={startGoogleLogin}>
              Google로 로그인
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
