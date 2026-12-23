"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { api, ApiError } from "@/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type InviteInfo = { name: string | null; email: string };
type InviteState =
  | { step: "loading" }
  | { step: "invalid"; message: string }
  | { step: "form"; token: string; invite: InviteInfo }
  | { step: "done"; invite: InviteInfo };

const PASSWORD_MIN = 6;

function message(error: unknown) {
  return error instanceof ApiError || error instanceof Error ? error.message : "요청을 처리하지 못했습니다.";
}

export function InviteForm() {
  const [state, setState] = useState<InviteState>({ step: "loading" });
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  // 초대 메일의 링크(/invite?token=...)에서 토큰을 읽어 백엔드에 확인합니다.
  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token") ?? "";
    const check = token
      ? api<InviteInfo>(`/contact/invite?token=${encodeURIComponent(token)}`)
      : Promise.reject(new Error("초대 링크가 올바르지 않습니다. 메일의 링크를 다시 열어 주세요."));
    check
      .then((invite) => setState({ step: "form", token, invite }))
      .catch((error: unknown) => setState({ step: "invalid", message: message(error) }));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || state.step !== "form") return;
    const fields = new FormData(event.currentTarget);
    const password = String(fields.get("password") ?? "");
    if (password.length < PASSWORD_MIN) {
      setError(`비밀번호는 ${PASSWORD_MIN}자 이상이어야 합니다.`);
      return;
    }
    if (password !== fields.get("confirm")) {
      setError("비밀번호 확인이 일치하지 않습니다.");
      return;
    }
    setPending(true);
    setError("");
    try {
      const invite = await api<InviteInfo>("/contact/invite", { token: state.token, password });
      setState({ step: "done", invite });
    } catch (error) {
      setError(message(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="grid flex-1 place-items-center bg-muted/40 p-5 dark:bg-background">
      <Card className="w-full max-w-[380px] rounded-2xl">
        <CardHeader>
          <h1 className="text-2xl font-bold">비밀번호 등록</h1>
          <CardDescription>
            {state.step === "form" && `${state.invite.name ?? state.invite.email}님, 로그인에 사용할 비밀번호를 정해 주세요.`}
            {state.step === "done" && "비밀번호를 등록했습니다."}
            {state.step === "loading" && "초대 링크를 확인하는 중…"}
            {state.step === "invalid" && "초대 링크를 사용할 수 없습니다."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {state.step === "invalid" && <p role="alert" className="text-sm text-destructive">{state.message}</p>}
          {state.step === "form" && (
            <form className="grid gap-3" onSubmit={submit}>
              <Label htmlFor="invite-email">이메일</Label>
              <Input id="invite-email" name="email" type="email" autoComplete="username" value={state.invite.email} readOnly />
              <Label htmlFor="invite-password">비밀번호</Label>
              <Input id="invite-password" name="password" type="password" autoComplete="new-password" minLength={PASSWORD_MIN} required />
              <Label htmlFor="invite-confirm">비밀번호 확인</Label>
              <Input id="invite-confirm" name="confirm" type="password" autoComplete="new-password" minLength={PASSWORD_MIN} required />
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" disabled={pending}>{pending ? "등록 중…" : "비밀번호 등록"}</Button>
            </form>
          )}
          {state.step === "done" && (
            <div className="grid gap-3">
              <p className="text-sm">이제 <strong>{state.invite.email}</strong>과 등록한 비밀번호로 로그인할 수 있습니다.</p>
              <Button asChild><Link href="/login">로그인하러 가기</Link></Button>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
