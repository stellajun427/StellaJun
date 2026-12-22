"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Contact, List, PenLine } from "lucide-react";
import { api, ApiError } from "@/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const PAGE_SIZE = 20;
const BLOCK_SIZE = 10;

type MailSummary = { id: string; created_at: string; sender: string; to: string[]; subject: string; status: string };
type MailPage = { page: number; page_size: number; total: number; items: MailSummary[] };
type MailDetail = MailSummary & { reply_to: string[]; text: string; html: string };

const STATUS_LABELS: Record<string, string> = {
  delivered: "전달됨", sent: "발송됨", bounced: "반송", complained: "스팸 신고",
  delivery_delayed: "지연", opened: "열람", clicked: "클릭", queued: "대기", scheduled: "예약",
};

function formatDate(value: string) {
  const date = new Date(value.replace(" ", "T"));
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short" });
}

function htmlToText(html: string) {
  return new DOMParser().parseFromString(html, "text/html").body.textContent ?? "";
}

function ErrorNotice({ error }: { error: { status: number; message: string } }) {
  return (
    <div role="alert" className="rounded-xl border p-6 text-sm">
      <p className="text-destructive">{error.message}</p>
      {error.status === 401 && (
        <Link href="/login" className="mt-3 inline-block underline underline-offset-4">로그인 페이지로 이동</Link>
      )}
    </div>
  );
}

function toError(error: unknown) {
  return error instanceof ApiError
    ? { status: error.status, message: error.message }
    : { status: 0, message: error instanceof Error ? error.message : "요청을 처리하지 못했습니다." };
}

function Pagination({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (page: number) => void }) {
  const blockStart = Math.floor((page - 1) / BLOCK_SIZE) * BLOCK_SIZE + 1;
  const blockEnd = Math.min(blockStart + BLOCK_SIZE - 1, totalPages);
  const pages = Array.from({ length: blockEnd - blockStart + 1 }, (_, index) => blockStart + index);
  const iconButton = (label: string, target: number, disabled: boolean, Icon: typeof ChevronLeft) => (
    <Button variant="ghost" size="icon" aria-label={label} disabled={disabled} onClick={() => onPage(target)}>
      <Icon aria-hidden="true" />
    </Button>
  );

  return (
    <nav aria-label="메일 목록 페이지" className="mt-4 flex flex-wrap items-center justify-center gap-1">
      {iconButton("첫 페이지", 1, page === 1, ChevronsLeft)}
      {iconButton("이전 10페이지", blockStart - 1, blockStart === 1, ChevronLeft)}
      {pages.map((number) => (
        <Button key={number} variant={number === page ? "default" : "ghost"} size="icon"
          aria-current={number === page ? "page" : undefined} onClick={() => onPage(number)}>
          {number}
        </Button>
      ))}
      {iconButton("다음 10페이지", blockEnd + 1, blockEnd >= totalPages, ChevronRight)}
      {iconButton("마지막 페이지", totalPages, page === totalPages, ChevronsRight)}
    </nav>
  );
}

function MailList() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<MailPage | null>(null);
  const [error, setError] = useState<{ status: number; message: string } | null>(null);
  const [openId, setOpenId] = useState("");
  const [details, setDetails] = useState<Record<string, MailDetail | string>>({});

  useEffect(() => {
    let active = true;
    api<MailPage>(`/contact/admin/emails?page=${page}`)
      .then((result) => { if (active) { setData(result); setError(null); } })
      .catch((error: unknown) => { if (active) setError(toError(error)); });
    return () => { active = false; };
  }, [page]);

  const toggle = useCallback(async (id: string) => {
    setOpenId((current) => (current === id ? "" : id));
    if (details[id]) return;
    try {
      const detail = await api<MailDetail>(`/contact/admin/emails/${encodeURIComponent(id)}`);
      setDetails((current) => ({ ...current, [id]: detail }));
    } catch (error) {
      setDetails((current) => ({ ...current, [id]: toError(error).message }));
    }
  }, [details]);

  if (error) return <ErrorNotice error={error} />;
  if (!data) return <p className="py-10 text-center text-sm text-muted-foreground">불러오는 중…</p>;

  const totalPages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
  return (
    <div>
      <p className="mb-2 text-sm text-muted-foreground">전체 {data.total.toLocaleString("ko-KR")}통 · {page}/{totalPages} 페이지</p>
      {data.items.length === 0 ? (
        <p className="rounded-xl border py-10 text-center text-sm text-muted-foreground">메일이 없습니다.</p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {data.items.map((mail) => {
            const open = openId === mail.id;
            const detail = details[mail.id];
            return (
              <li key={mail.id}>
                <button type="button" aria-expanded={open} aria-controls={`mail-${mail.id}`} onClick={() => toggle(mail.id)}
                  className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left text-sm hover:bg-muted/50">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{mail.subject}</span>
                    <span className="block truncate text-xs text-muted-foreground">받는 사람 {mail.to.join(", ")}</span>
                  </span>
                  <span className="hidden shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground sm:inline">
                    {STATUS_LABELS[mail.status] ?? (mail.status || "—")}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{formatDate(mail.created_at)}</span>
                  <ChevronDown className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
                </button>
                {open && (
                  <div id={`mail-${mail.id}`} className="border-t bg-muted/30 px-4 py-4 text-sm">
                    {!detail && <p className="text-muted-foreground">불러오는 중…</p>}
                    {typeof detail === "string" && <p role="alert" className="text-destructive">{detail}</p>}
                    {detail && typeof detail !== "string" && (
                      <>
                        <dl className="grid grid-cols-[5rem_1fr] gap-y-1 text-xs">
                          <dt className="text-muted-foreground">보낸 사람</dt><dd>{detail.sender}</dd>
                          <dt className="text-muted-foreground">받는 사람</dt><dd>{detail.to.join(", ")}</dd>
                          {detail.reply_to.length > 0 && (<><dt className="text-muted-foreground">회신 주소</dt><dd>{detail.reply_to.join(", ")}</dd></>)}
                        </dl>
                        <p className="mt-3 whitespace-pre-wrap leading-6">{detail.text || htmlToText(detail.html) || "(본문 없음)"}</p>
                      </>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Pagination page={page} totalPages={totalPages} onPage={(next) => { setPage(next); setOpenId(""); }} />
    </div>
  );
}

function MailCompose({ onSent }: { onSent: () => void }) {
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ status: number; message: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await api<{ id: string }>("/contact/admin/emails", { to, subject, content });
      onSent();
    } catch (error) {
      setError(toError(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-xl border p-5">
      <div className="grid gap-2">
        <Label htmlFor="compose-to">받는 사람</Label>
        <Input id="compose-to" type="email" required placeholder="name@example.com" value={to} onChange={(event) => setTo(event.target.value)} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="compose-subject">제목</Label>
        <Input id="compose-subject" required maxLength={200} value={subject} onChange={(event) => setSubject(event.target.value)} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="compose-content">내용</Label>
        <textarea id="compose-content" required maxLength={20000} rows={10} value={content} onChange={(event) => setContent(event.target.value)}
          className="w-full resize-y rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50" />
      </div>
      {error && <ErrorNotice error={error} />}
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>{pending ? "보내는 중…" : "보내기"}</Button>
      </div>
    </form>
  );
}

export function MailAdmin() {
  const [view, setView] = useState<"list" | "compose">("list");
  const [notice, setNotice] = useState("");

  return (
    <>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight">메일 관리</h1>
        <div className="flex gap-2" role="group" aria-label="메일 관리 화면">
          <Button size="sm" variant={view === "list" ? "default" : "outline"} aria-pressed={view === "list"}
            onClick={() => { setView("list"); setNotice(""); }}>
            <List aria-hidden="true" /> 메일 목록
          </Button>
          <Button size="sm" variant={view === "compose" ? "default" : "outline"} aria-pressed={view === "compose"}
            onClick={() => { setView("compose"); setNotice(""); }}>
            <PenLine aria-hidden="true" /> 메일 쓰기
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/mail/address-book">
              <Contact aria-hidden="true" /> 주소록
            </Link>
          </Button>
        </div>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">Resend로 보낸 메일 기록입니다. 받은 메일은 hello@stellajun.com 메일함에서 확인하세요.</p>
      {notice && <p role="status" className="mt-4 text-sm text-emerald-700 dark:text-emerald-400">{notice}</p>}
      <section className="mt-6">
        {view === "list"
          ? <MailList />
          : <MailCompose onSent={() => { setNotice("메일을 보냈습니다."); setView("list"); }} />}
      </section>
    </>
  );
}
