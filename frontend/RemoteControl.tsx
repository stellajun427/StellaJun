import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Bot, CodeXml } from "lucide-react";
import { Button } from "@/components/ui/button";
import langcookIcon from "./assets/langcook-icon.png";

type ToolItem = {
  name: string;
  href: string;
  icon: React.ReactNode;
};

type ToolGroup = {
  id: "ai" | "dev";
  title: string;
  triggerIcon: React.ReactNode;
  items: ToolItem[];
};

const TOOL_GROUPS: ToolGroup[] = [
  {
    id: "ai",
    title: "AI 도구",
    triggerIcon: <Bot className="size-5" aria-hidden="true" />,
    items: [
      {
        name: "ChatGPT",
        href: "https://chatgpt.com",
        icon: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden="true">
            <path d="M12 3.2a4 4 0 0 1 3.5 2.05 4 4 0 0 1 4.9 3.65 4 4 0 0 1-1.35 3.1 4 4 0 0 1-1.45 5.85 4 4 0 0 1-3.55.55 4 4 0 0 1-5.6-1.45 4 4 0 0 1-4.9-3.65 4 4 0 0 1 1.35-3.1 4 4 0 0 1 1.45-5.85A4 4 0 0 1 12 3.2Z" />
            <circle cx="12" cy="12" r="2.6" />
          </svg>
        ),
      },
      {
        name: "Claude",
        href: "https://claude.ai",
        icon: (
          <svg viewBox="0 0 24 24" fill="none" stroke="#D97757" strokeWidth="2.1" strokeLinecap="round" className="size-5" aria-hidden="true">
            <line x1="12" y1="3" x2="12" y2="21" />
            <line x1="4.2" y1="7.5" x2="19.8" y2="16.5" />
            <line x1="19.8" y1="7.5" x2="4.2" y2="16.5" />
            <line x1="7.5" y1="4.2" x2="16.5" y2="19.8" />
            <line x1="16.5" y1="4.2" x2="7.5" y2="19.8" />
          </svg>
        ),
      },
      {
        name: "Gemini",
        href: "https://gemini.google.com",
        icon: (
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
            <defs>
              <linearGradient id="gemini-sparkle-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#EA4335" />
                <stop offset="35%" stopColor="#FBBC05" />
                <stop offset="68%" stopColor="#34A853" />
                <stop offset="100%" stopColor="#4285F4" />
              </linearGradient>
            </defs>
            <path
              fill="url(#gemini-sparkle-grad)"
              d="M12 2c.7 5.2 4.8 9.3 10 10-5.2.7-9.3 4.8-10 10-.7-5.2-4.8-9.3-10-10 5.2-.7 9.3-4.8 10-10Z"
            />
          </svg>
        ),
      },
      {
        name: "Grok",
        href: "https://grok.com",
        icon: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5" aria-hidden="true">
            <circle cx="12" cy="12" r="6.5" />
            <line x1="5" y1="19" x2="19" y2="5" />
          </svg>
        ),
      },
      {
        name: "Hugging Face",
        href: "https://huggingface.co",
        icon: (
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
            <circle cx="12" cy="11.5" r="8" fill="#FFD21E" />
            <circle cx="9.2" cy="10.2" r="1.1" fill="#1F2937" />
            <circle cx="14.8" cy="10.2" r="1.1" fill="#1F2937" />
            <path d="M9 13.5c1 1.4 5 1.4 6 0" fill="none" stroke="#1F2937" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M5.5 15.5c-.8 1-.8 2.8.8 3.3 1.4.4 2.4-.6 2.7-1.8M18.5 15.5c.8 1 .8 2.8-.8 3.3-1.4.4-2.4-.6-2.7-1.8" fill="#FF9D0B" stroke="#1F2937" strokeWidth="0.9" strokeLinecap="round" />
          </svg>
        ),
      },
      {
        name: "Higgsfield",
        href: "https://higgsfield.ai",
        icon: (
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
            <rect x="2" y="2" width="20" height="20" rx="5" fill="#C6F806" />
            <path
              d="M6.5 12.5c1.5-4 4-4 3 0s1.5 4 3 0 3.5-4 4.5-1.5"
              fill="none"
              stroke="#111111"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ),
      },
      {
        name: "Ollama",
        href: "https://ollama.com",
        icon: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden="true">
            <path d="M8 8V4.5c0-.8 1-.8 1.5 0L10.5 7h3l1-2.5c.5-.8 1.5-.8 1.5 0V8c1.5 1.2 2.2 3 2 5.2-.2 3-2.4 5.8-6 5.8s-5.8-2.8-6-5.8C5.8 11 6.5 9.2 8 8Z" />
            <circle cx="9.8" cy="11.5" r="0.8" fill="currentColor" stroke="none" />
            <circle cx="14.2" cy="11.5" r="0.8" fill="currentColor" stroke="none" />
            <path d="M11 14.2c.6.6 1.4.6 2 0" />
          </svg>
        ),
      },
    ],
  },
  {
    id: "dev",
    title: "개발 도구",
    triggerIcon: <CodeXml className="size-5" aria-hidden="true" />,
    items: [
      {
        name: "GitHub",
        href: "https://github.com",
        icon: (
          <svg viewBox="0 0 24 24" fill="currentColor" className="size-5" aria-hidden="true">
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
            />
          </svg>
        ),
      },
      {
        name: "Cloudflare",
        href: "https://www.cloudflare.com",
        icon: (
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
            <path
              fill="#F38020"
              d="M17.2 17.5H6.3a3.6 3.6 0 0 1-.4-7.18A5.2 5.2 0 0 1 16 9.3a4 4 0 0 1 1.2 8.2Z"
            />
            <path
              fill="#FAAE40"
              d="M18 11.1a3.2 3.2 0 0 1 .4 6.4h-2.1v-6.2c.55-.15 1.13-.2 1.7-.2Z"
            />
          </svg>
        ),
      },
      {
        name: "Vercel",
        href: "https://vercel.com",
        icon: (
          <svg viewBox="0 0 24 24" fill="currentColor" className="size-4.5" aria-hidden="true">
            <polygon points="12,3 22,20 2,20" />
          </svg>
        ),
      },
      {
        name: "Next.js",
        href: "https://nextjs.org/",
        icon: <CodeXml className="size-5" aria-hidden="true" />,
      },
      {
        name: "Neon",
        href: "https://neon.tech",
        icon: (
          <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
            <path
              d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v11.8c0 1.2-1.45 1.8-2.3.95L14 15.5V19a1 1 0 0 1-1 1H6.5A2.5 2.5 0 0 1 4 17.5v-11Z"
              stroke="#00E599"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M8.5 15V9l5.5 6.5V9" stroke="#00E599" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
      },
      {
        name: "Docker",
        href: "https://www.docker.com",
        icon: (
          <svg viewBox="0 0 24 24" fill="#2496ED" className="size-5" aria-hidden="true">
            <path d="M13 6h2.2v2.2H13V6Zm-2.7 0h2.2v2.2h-2.2V6Zm0 2.7h2.2v2.2h-2.2V8.7Zm-2.7 0h2.2v2.2H7.6V8.7Zm-2.7 0h2.2v2.2H4.9V8.7Zm8.1 0h2.2v2.2H13V8.7Zm2.7 0h2.2v2.2h-2.2V8.7ZM3.2 12c-.1 3.7 2.5 6.8 6.8 6.8 4.9 0 8.5-2.6 10-6.7.8.1 1.8-.1 2.4-.9-.7-.5-1.6-.6-2.3-.3.1-.9-.3-1.8-1-2.4-.6.7-.9 1.7-.7 2.6-.7.4-1.5.5-2.3.5H3.2V12Z" />
          </svg>
        ),
      },
      {
        name: "Kubernetes",
        href: "https://kubernetes.io",
        icon: (
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
            <polygon points="12,2 19.8,5.8 21.7,14.2 16.3,21 7.7,21 2.3,14.2 4.2,5.8" fill="#326CE5" />
            <circle cx="12" cy="12" r="3.4" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
            <path d="M12 5.2v3.4M12 15.4v3.4M6.1 8.6l3 1.7M14.9 13.7l3 1.7M17.9 8.6l-3 1.7M9.1 13.7l-3 1.7" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        ),
      },
      {
        name: "AWS",
        href: "https://aws.amazon.com",
        icon: (
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
            <text x="12" y="12.5" textAnchor="middle" fill="currentColor" fontSize="8.5" fontWeight="700" fontFamily="sans-serif">
              aws
            </text>
            <path d="M5 15.5c4.2 3 9.8 3 14 0" fill="none" stroke="#FF9900" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M17.2 14.5l2.2.7-.8 2.1" fill="none" stroke="#FF9900" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
      },
      {
        name: "Supabase",
        href: "https://supabase.com",
        icon: (
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
            <path
              fill="#3ECF8E"
              d="M13.5 21.2c-.6.75-1.8.33-1.8-.63V13.5h7.6c1 0 1.56 1.15.94 1.93L13.5 21.2Z"
            />
            <path
              fill="#249361"
              d="M10.5 2.8c.6-.75 1.8-.33 1.8.63v7.07H4.7c-1 0-1.56-1.15-.94-1.93L10.5 2.8Z"
            />
          </svg>
        ),
      },
      {
        name: "Langcook",
        href: "https://langcook.com/",
        icon: (
          <Image
            src={langcookIcon}
            alt=""
            aria-hidden="true"
            className="size-5 rounded-sm object-contain"
          />
        ),
      },
    ],
  },
];

const REMOTE_SOCIAL_LINKS = [
  {
    label: "YouTube",
    href: "https://www.youtube.com/channel/UCmoh9syrfE-znmHOItqSUnA",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden="true">
        <rect x="2.5" y="5" width="19" height="14" rx="4" />
        <polygon points="10 9 15.5 12 10 15 10 9" />
      </svg>
    ),
  },
  {
    label: "X",
    href: "https://x.com/StellaJun427",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="size-4.5" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/stellajun427/",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.75" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
];

export function RemoteControl() {
  const [openGroupId, setOpenGroupId] = useState<ToolGroup["id"] | null>(null);
  const remoteRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!openGroupId) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (remoteRef.current && !remoteRef.current.contains(event.target as Node)) {
        setOpenGroupId(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenGroupId(null);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openGroupId]);

  const activeGroup = TOOL_GROUPS.find((group) => group.id === openGroupId) ?? null;

  return (
    <aside
      ref={remoteRef}
      aria-label="리모컨"
      className="fixed top-4 bottom-4 left-4 z-20 flex w-14 flex-col items-center rounded-3xl border border-current bg-background py-3"
    >
      <nav aria-label="도구 모음" className="flex flex-col items-center gap-2">
        {TOOL_GROUPS.map((group) => {
          const isActive = openGroupId === group.id;
          return (
            <Button
              key={group.id}
              type="button"
              variant="ghost"
              size="icon"
              aria-label={group.title}
              aria-expanded={isActive}
              title={group.title}
              onClick={() => setOpenGroupId((prev) => (prev === group.id ? null : group.id))}
              className={
                isActive
                  ? "size-10 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80 hover:text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "size-10 rounded-xl"
              }
            >
              {group.triggerIcon}
            </Button>
          );
        })}
      </nav>

      {activeGroup && (
        <div
          role="region"
          aria-label={activeGroup.title}
          className="absolute top-0 left-full ml-3 w-56 rounded-2xl border border-border bg-popover p-3 text-popover-foreground shadow-lg"
        >
          <div className="px-2.5 pt-1 pb-2 text-xs font-semibold text-muted-foreground">
            {activeGroup.title}
          </div>
          <ul className="flex flex-col gap-0.5">
            {activeGroup.items.map((item) => (
              <li key={item.name}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setOpenGroupId(null)}
                  className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  <span className="flex size-6 shrink-0 items-center justify-center">
                    {item.icon}
                  </span>
                  <span>{item.name}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <nav aria-label="소셜 바로가기" className="mt-auto flex flex-col items-center gap-2">
        {REMOTE_SOCIAL_LINKS.map(({ label, href, icon }) => (
          <Button key={label} asChild variant="ghost" size="icon" className="rounded-xl">
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              title={label}
            >
              {icon}
            </a>
          </Button>
        ))}
      </nav>
    </aside>
  );
}
