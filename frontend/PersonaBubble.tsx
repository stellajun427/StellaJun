import { UserRound } from "lucide-react";

export type Persona = { name: string; role: string; personality: string; greeting: string; closing: string };

export function PersonaBubble({ persona, message }: { persona: Persona; message: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted" aria-hidden="true">
        <UserRound className="size-5 text-muted-foreground" />
      </span>
      <div>
        <p className="text-sm font-semibold">
          {persona.name} <span className="font-normal text-muted-foreground">· {persona.role}</span>
        </p>
        <p className="mt-1 rounded-xl rounded-tl-none bg-muted px-4 py-3 text-sm">{message}</p>
      </div>
    </div>
  );
}
