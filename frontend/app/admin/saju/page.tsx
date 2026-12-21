import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { PersonaAdmin } from "./PersonaAdmin";

export default function SajuPersonaAdminPage() {
  return (
    <main className="mx-auto w-[calc(100%-2rem)] max-w-[70rem] flex-1 py-10 md:w-[70%]">
      <Link href="/admin" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" aria-hidden="true" /> 멀티 에이전트 사무실
      </Link>
      <PersonaAdmin agentId="saju" />
    </main>
  );
}
