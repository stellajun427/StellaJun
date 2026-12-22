import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { AddressBook } from "./AddressBook";

export default function AddressBookPage() {
  return (
    <main className="mx-auto w-[calc(100%-2rem)] max-w-[70rem] flex-1 py-10 md:w-[70%]">
      <Link href="/admin/mail" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" aria-hidden="true" /> 메일 관리
      </Link>
      <h1 className="mt-3 text-2xl font-bold tracking-tight">주소록 관리</h1>
      <p className="mt-1 text-sm text-muted-foreground">메일을 보낼 사람을 관리합니다. 관리자 계정으로 Google 로그인해야 볼 수 있습니다.</p>
      <AddressBook />
    </main>
  );
}
