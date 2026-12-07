import { useState } from "react";
import type { FormEvent } from "react";
import { api } from "./api";

type LoginResponse = {
  ok?: boolean;
  user?: {
    id?: string;
    email?: string;
  };
};

export function LoginForm({
  onLogin,
  onBack,
}: {
  onLogin: (email: string) => void;
  onBack?: () => void;
}) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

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
      onLogin(data.user.email);
    } catch (error) {
      setError(error instanceof Error ? error.message : "로그인에 실패했습니다.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="login-screen">
      <form className="login-card" onSubmit={submit}>
        <h1>내비서 로그인</h1>
        <p>등록된 이메일로 로그인하세요.</p>
        <label htmlFor="email">이메일</label>
        <input id="email" name="email" type="email" autoComplete="username"
          placeholder="example@email.com" required />
        <label htmlFor="password">비밀번호</label>
        <input id="password" name="password" type="password"
          autoComplete="current-password" required />
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={pending}>
          {pending ? "로그인 중…" : "로그인"}
        </button>
        {onBack && (
          <button
            type="button"
            className="login-back-button"
            onClick={onBack}
            disabled={pending}
          >
            메인으로 돌아가기
          </button>
        )}
      </form>
    </main>
  );
}
