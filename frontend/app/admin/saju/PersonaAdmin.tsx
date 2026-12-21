"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { ExternalLink, UserRound } from "lucide-react";
import { api, ApiError } from "@/api";
import { type Persona } from "@/PersonaBubble";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FieldError = { status: number; message: string };

const FIELDS: { key: keyof Persona; label: string; max: number; multiline: boolean; hint: string }[] = [
  { key: "name", label: "이름", max: 30, multiline: false, hint: "사주 화면에 표시되는 상담사 이름" },
  { key: "role", label: "역할", max: 30, multiline: false, hint: "이름 옆에 붙는 직함" },
  { key: "personality", label: "성격 · 말투", max: 300, multiline: true, hint: "관리용 메모입니다. 사주 화면에는 보이지 않습니다." },
  { key: "greeting", label: "인사말", max: 300, multiline: true, hint: "풀이 결과 위에 표시" },
  { key: "closing", label: "맺음말", max: 300, multiline: true, hint: "풀이 결과 아래에 표시" },
];

const TEXTAREA_CLASS = "w-full resize-y rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

function toError(error: unknown): FieldError {
  return error instanceof ApiError
    ? { status: error.status, message: error.message }
    : { status: 0, message: error instanceof Error ? error.message : "요청을 처리하지 못했습니다." };
}

export function PersonaAdmin({ agentId }: { agentId: string }) {
  const [persona, setPersona] = useState<Persona | null>(null);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState<FieldError | null>(null);
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    api<Persona>(`/agent/personas/${agentId}`)
      .then(setPersona)
      .catch((error: unknown) => setLoadError(toError(error).message));
  }, [agentId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!persona) return;
    setPending(true);
    setSaveError(null);
    setNotice("");
    try {
      setPersona(await api<Persona>(`/agent/admin/personas/${agentId}`, persona));
      setNotice("저장했습니다. 사주 화면에 바로 반영됩니다.");
    } catch (error) {
      setSaveError(toError(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">사주 상담사 페르소나</h1>
          <p className="mt-1 text-sm text-muted-foreground">사주풀이 화면에 나오는 상담사의 이름과 말을 정합니다.</p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/saju">사주 화면 보기 <ExternalLink aria-hidden="true" /></Link>
        </Button>
      </div>

      {loadError && <p role="alert" className="mt-6 rounded-xl border p-6 text-sm text-destructive">{loadError}</p>}
      {!persona && !loadError && <p className="mt-6 text-sm text-muted-foreground">불러오는 중…</p>}

      {persona && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_20rem]">
          <form onSubmit={submit} className="grid gap-4 rounded-xl border p-5">
            {FIELDS.map(({ key, label, max, multiline, hint }) => (
              <div key={key} className="grid gap-2">
                <Label htmlFor={`persona-${key}`}>{label}</Label>
                {multiline ? (
                  <textarea id={`persona-${key}`} required maxLength={max} rows={3} value={persona[key]} className={TEXTAREA_CLASS}
                    onChange={(event) => setPersona({ ...persona, [key]: event.target.value })} />
                ) : (
                  <Input id={`persona-${key}`} required maxLength={max} value={persona[key]}
                    onChange={(event) => setPersona({ ...persona, [key]: event.target.value })} />
                )}
                <p className="text-xs text-muted-foreground">{hint} · {persona[key].length}/{max}</p>
              </div>
            ))}
            {saveError && (
              <div role="alert" className="rounded-xl border p-4 text-sm">
                <p className="text-destructive">{saveError.message}</p>
                {saveError.status === 401 && (
                  <Link href="/login" className="mt-2 inline-block underline underline-offset-4">로그인 페이지로 이동</Link>
                )}
              </div>
            )}
            {notice && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">{notice}</p>}
            <div className="flex justify-end">
              <Button type="submit" disabled={pending}>{pending ? "저장 중…" : "저장"}</Button>
            </div>
          </form>

          <aside aria-label="미리보기" className="h-fit rounded-xl border p-5">
            <p className="text-xs font-semibold text-muted-foreground">미리보기</p>
            <div className="mt-4 flex items-center gap-3">
              <span className="grid size-12 place-items-center rounded-full bg-muted" aria-hidden="true">
                <UserRound className="size-6 text-muted-foreground" />
              </span>
              <div>
                <p className="font-semibold">{persona.name || "이름"}</p>
                <p className="text-xs text-muted-foreground">{persona.role || "역할"}</p>
              </div>
            </div>
            <p className="mt-4 rounded-xl bg-muted p-3 text-sm">{persona.greeting || "인사말"}</p>
            <p className="mt-2 rounded-xl bg-muted p-3 text-sm">{persona.closing || "맺음말"}</p>
          </aside>
        </div>
      )}
    </>
  );
}
