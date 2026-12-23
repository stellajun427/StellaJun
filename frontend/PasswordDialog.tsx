"use client";

import { useState, type FormEvent } from "react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type PasswordDialogProps = { email: string; open: boolean; onOpenChange: (open: boolean) => void };

// 현재 비밀번호를 확인한 뒤 새 비밀번호로 바꿉니다. 실제 확인과 변경은 백엔드(/auth/change-password)가 합니다.
export function PasswordDialog({ email, open, onOpenChange }: PasswordDialogProps) {
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  function changeOpen(next: boolean) {
    if (!next) {
      setError("");
      setDone(false);
    }
    onOpenChange(next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const currentPassword = String(fields.get("current_password") ?? "");
    const newPassword = String(fields.get("new_password") ?? "");
    const confirmPassword = String(fields.get("confirm_password") ?? "");
    setError("");
    if (newPassword.length < 6) return setError("새 비밀번호는 6자 이상이어야 합니다.");
    if (newPassword !== confirmPassword) return setError("새 비밀번호 확인이 일치하지 않습니다.");

    setPending(true);
    try {
      const data = await api<{ ok?: boolean }>("/auth/change-password", {
        email,
        current_password: currentPassword,
        new_password: newPassword,
      });
      if (!data?.ok) throw new Error("비밀번호 변경 응답이 올바르지 않습니다.");
      form.reset();
      setDone(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "비밀번호를 바꾸지 못했습니다.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent className="max-w-sm">
        <DialogTitle>비밀번호 변경</DialogTitle>
        <DialogDescription>{email}</DialogDescription>
        {done ? (
          <div className="grid gap-4">
            <p className="text-sm">비밀번호를 바꿨습니다. 다음 로그인부터 새 비밀번호를 사용하세요.</p>
            <Button type="button" onClick={() => changeOpen(false)}>
              닫기
            </Button>
          </div>
        ) : (
          <form className="grid gap-3" onSubmit={submit}>
            <div className="grid gap-1.5">
              <Label htmlFor="current_password">현재 비밀번호</Label>
              <Input id="current_password" name="current_password" type="password" autoComplete="current-password" required />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="new_password">새 비밀번호 (6자 이상)</Label>
              <Input id="new_password" name="new_password" type="password" autoComplete="new-password" minLength={6} maxLength={72} required />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="confirm_password">새 비밀번호 확인</Label>
              <Input id="confirm_password" name="confirm_password" type="password" autoComplete="new-password" minLength={6} maxLength={72} required />
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" disabled={pending}>
              {pending ? "변경하는 중…" : "비밀번호 변경"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
