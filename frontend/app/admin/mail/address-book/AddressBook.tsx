"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, apiDelete, ApiError } from "@/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AddressEntry = { id: number; name: string; email: string; team: string | null; role: string | null };
type AddressBookResponse = { items: AddressEntry[] };
type ErrorState = { status: number; message: string };

function toError(error: unknown): ErrorState {
  if (error instanceof ApiError) return { status: error.status, message: error.message };
  return { status: 0, message: error instanceof Error ? error.message : "요청을 처리하지 못했습니다." };
}

function ErrorNotice({ error }: { error: ErrorState }) {
  const hint = error.status === 401 || error.status === 403 ? " 로그인 화면에서 관리자 계정으로 Google 로그인해 주세요." : "";
  return <p role="alert" className="mt-4 text-sm text-destructive">{error.message}{hint}</p>;
}

function AddForm({ onAdded }: { onAdded: (entry: AddressEntry) => void }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ErrorState | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setPending(true);
    setError(null);
    try {
      const entry = await api<AddressEntry>("/contact/admin/address-book", {
        name: fields.get("name"),
        email: fields.get("email"),
        team: fields.get("team"),
        role: fields.get("role"),
      });
      form.reset();
      onAdded(entry);
    } catch (error) {
      setError(toError(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 rounded-2xl border bg-card p-4" aria-label="주소 추가">
      <div className="grid gap-3 sm:grid-cols-[1fr_1.5fr_0.7fr_1fr_auto] sm:items-end">
        <div className="grid gap-1.5"><Label htmlFor="ab-name">이름</Label><Input id="ab-name" name="name" required maxLength={50} /></div>
        <div className="grid gap-1.5"><Label htmlFor="ab-email">이메일</Label><Input id="ab-email" name="email" type="email" required maxLength={254} /></div>
        <div className="grid gap-1.5"><Label htmlFor="ab-team">팀</Label><Input id="ab-team" name="team" maxLength={50} /></div>
        <div className="grid gap-1.5"><Label htmlFor="ab-role">역할</Label><Input id="ab-role" name="role" maxLength={100} /></div>
        <Button type="submit" disabled={pending}>{pending ? "추가 중…" : "추가"}</Button>
      </div>
      {error && <ErrorNotice error={error} />}
    </form>
  );
}

export function AddressBook() {
  const [items, setItems] = useState<AddressEntry[] | null>(null);
  const [error, setError] = useState<ErrorState | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);

  const load = useCallback(() => {
    api<AddressBookResponse>("/contact/admin/address-book")
      .then((data) => { setItems(data.items); setError(null); })
      .catch((error: unknown) => setError(toError(error)));
  }, []);

  useEffect(load, [load]);

  async function remove(id: number) {
    if (confirmId !== id) {
      setConfirmId(id);
      return;
    }
    setConfirmId(null);
    try {
      await apiDelete<{ ok: boolean }>(`/contact/admin/address-book/${id}`);
      setItems((current) => current?.filter((item) => item.id !== id) ?? current);
    } catch (error) {
      setError(toError(error));
    }
  }

  return (
    <>
      <AddForm onAdded={(entry) => setItems((current) => [...(current ?? []), entry])} />
      {error && <ErrorNotice error={error} />}
      {!items && !error && <p className="mt-6 text-sm text-muted-foreground">주소록을 불러오는 중…</p>}
      {items && (
        <div className="mt-6 overflow-x-auto rounded-2xl border">
          <table className="w-full text-sm">
            <caption className="sr-only">주소록</caption>
            <thead className="bg-muted/50 text-left text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">이름</th>
                <th scope="col" className="px-4 py-2 font-medium">이메일</th>
                <th scope="col" className="px-4 py-2 font-medium">팀</th>
                <th scope="col" className="px-4 py-2 font-medium">역할</th>
                <th scope="col" className="px-4 py-2"><span className="sr-only">관리</span></th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">주소록이 비어 있습니다.</td></tr>
              )}
              {items.map((item) => (
                <tr key={item.id} className="border-t">
                  <td className="px-4 py-2 font-medium">{item.name}</td>
                  <td className="px-4 py-2">{item.email}</td>
                  <td className="px-4 py-2">{item.team ?? "-"}</td>
                  <td className="px-4 py-2">{item.role ?? "-"}</td>
                  <td className="px-4 py-2 text-right">
                    <Button type="button" size="sm" variant={confirmId === item.id ? "destructive" : "ghost"}
                      onClick={() => void remove(item.id)} onBlur={() => setConfirmId(null)}>
                      {confirmId === item.id ? "정말 삭제" : "삭제"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t px-4 py-2 text-xs text-muted-foreground">총 {items.length}명</p>
        </div>
      )}
    </>
  );
}
