"use client";

import Image from "next/image";
import { useRef, useState, type FormEvent } from "react";
import { Check, Copy, FileText, Mail, Paperclip, X } from "lucide-react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const MAX_FILES = 3;
const DOCUMENT_TYPES = ".pdf,.txt,.doc,.docx,.hwp";
const IMAGE_TYPES = ".jpg,.jpeg,.png,.gif,.webp";

export function MailDialog({ triggerClassName }: { triggerClassName: string }) {
  const [open, setOpen] = useState(false);
  const [recipient, setRecipient] = useState("");
  const [recipientError, setRecipientError] = useState("");
  const [copied, setCopied] = useState(false);
  const [replyTo, setReplyTo] = useState("");
  const [content, setContent] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const imageInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  async function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) return;
    setError("");
    setSent(false);
    if (recipient) return;
    try {
      const { email } = await api<{ email: string }>("/contact");
      setRecipient(email);
      setRecipientError("");
    } catch (error) {
      setRecipientError(error instanceof Error ? error.message : "받는 사람 주소를 불러오지 못했습니다.");
    }
  }

  async function copyRecipient() {
    if (!recipient) return;
    await navigator.clipboard.writeText(recipient);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function addFiles(list: FileList | null) {
    if (!list) return;
    const next = [...files, ...Array.from(list)];
    setError(next.length > MAX_FILES ? `첨부파일은 최대 ${MAX_FILES}개까지 보낼 수 있습니다.` : "");
    setFiles(next.slice(0, MAX_FILES));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const body = new FormData();
    body.append("reply_to", replyTo);
    body.append("content", content);
    files.forEach((file) => body.append("files", file));
    try {
      await api<{ sent: boolean }>("/contact", body);
      setSent(true);
      setContent("");
      setFiles([]);
    } catch (error) {
      setError(error instanceof Error ? error.message : "메일을 보내지 못했습니다.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger aria-label="메일 보내기" title="메일 보내기" className={triggerClassName}>
        <Mail className="size-5" aria-hidden="true" />
      </DialogTrigger>
      <DialogContent>
        <div className="flex items-start gap-3 pr-6">
          <Image src="/logo/logo.png" width={40} height={40} alt="" className="size-10 object-contain" />
          <div>
            <DialogTitle>메일 보내기</DialogTitle>
            <DialogDescription>아래에서 바로 보내거나, 본인 메일함에서 직접 발송하셔도 됩니다.</DialogDescription>
          </div>
        </div>

        <div className="rounded-xl border bg-muted/50 p-4 text-sm">
          <p className="text-xs text-muted-foreground">받는 사람 · 클릭하면 메일 주소가 복사됩니다</p>
          {recipient ? (
            <button type="button" onClick={copyRecipient} className="mt-2 inline-flex cursor-pointer items-center gap-2 font-semibold underline underline-offset-4">
              {recipient}
              {copied ? <Check className="size-4 text-emerald-600" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              <span className="sr-only" aria-live="polite">{copied ? "복사했습니다" : "복사"}</span>
            </button>
          ) : (
            <p className="mt-2 text-destructive">{recipientError || "불러오는 중…"}</p>
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            메일 주소를 복사해 본인 메일함에서 발송하셔도 됩니다. 아래 양식을 이용하면 바로 전송됩니다.
          </p>
        </div>

        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="mail-reply-to" className="text-xs text-muted-foreground">회신받을 이메일</Label>
            <Input id="mail-reply-to" type="email" required autoComplete="email" placeholder="you@example.com"
              value={replyTo} onChange={(event) => setReplyTo(event.target.value)} className="h-10" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="mail-content" className="text-xs text-muted-foreground">내용</Label>
            <textarea id="mail-content" required maxLength={5000} rows={6} placeholder="전달할 내용을 입력하세요"
              value={content} onChange={(event) => setContent(event.target.value)}
              className="w-full resize-y rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50" />
          </div>
          <div className="grid gap-2">
            <p className="text-xs text-muted-foreground">첨부파일 (선택, 최대 {MAX_FILES}개) — 이미지 또는 PDF/TXT/DOC/HWP 첨부 가능</p>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" disabled={files.length >= MAX_FILES} onClick={() => imageInput.current?.click()}>
                <Paperclip aria-hidden="true" /> 이미지 선택
              </Button>
              <Button type="button" variant="outline" size="sm" disabled={files.length >= MAX_FILES} onClick={() => fileInput.current?.click()}>
                <FileText aria-hidden="true" /> 파일 선택
              </Button>
              <input ref={imageInput} type="file" accept={IMAGE_TYPES} multiple hidden
                onChange={(event) => { addFiles(event.target.files); event.target.value = ""; }} />
              <input ref={fileInput} type="file" accept={DOCUMENT_TYPES} multiple hidden
                onChange={(event) => { addFiles(event.target.files); event.target.value = ""; }} />
            </div>
            {files.length > 0 && (
              <ul className="grid gap-1 text-sm">
                {files.map((file, index) => (
                  <li key={`${file.name}-${index}`} className="flex items-center justify-between gap-2 rounded-md bg-muted px-3 py-1.5">
                    <span className="truncate">{file.name}</span>
                    <button type="button" aria-label={`${file.name} 삭제`} className="cursor-pointer text-muted-foreground hover:text-foreground"
                      onClick={() => setFiles(files.filter((_, at) => at !== index))}>
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div aria-live="polite" className="text-sm">
            {error && <p role="alert" className="text-destructive">{error}</p>}
            {sent && <p className="text-emerald-700 dark:text-emerald-400">메일을 보냈습니다. 회신은 {replyTo}(으)로 드립니다.</p>}
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={pending || !replyTo.trim() || !content.trim()}>
              {pending ? "보내는 중…" : "보내기"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
