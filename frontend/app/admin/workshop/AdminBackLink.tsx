"use client";

import Link from "next/link";
import { Orbit } from "lucide-react";
import { useAppStore } from "@/lib/app-store";

// 천체도(/admin)는 관리자만 볼 수 있으므로 관리자에게만 돌아가기 버튼을 보여 줍니다.
export function AdminBackLink() {
  const isAdmin = useAppStore((state) => state.user?.isAdmin === true);
  if (!isAdmin) return null;
  return (
    <Link
      href="/admin"
      className="flex items-center gap-1 rounded-md border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs text-white hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <Orbit className="size-3.5" aria-hidden="true" /> 천체도로 돌아가기
    </Link>
  );
}
