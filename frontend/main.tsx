import "./index.css";
import { type MouseEvent, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { House, Search, UserRound } from "lucide-react";
import { LoginForm } from "./LoginForm";
import { Button } from "@/components/ui/button";
import { Chat } from "./Chat";
import { RemoteControl } from "./RemoteControl";
import titanicIcon from "./assets/titanic-icon.png";

function App() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [path, setPath] = useState(window.location.pathname);

  useEffect(() => {
    const syncPath = () => setPath(window.location.pathname);
    window.addEventListener("popstate", syncPath);
    return () => window.removeEventListener("popstate", syncPath);
  }, []);

  const handleNavigate = (event: MouseEvent<HTMLAnchorElement>, targetPath: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (path !== targetPath) window.history.pushState(null, "", targetPath);
    setPath(targetPath);
  };

  if (path === "/titanic") {
    return <main className="min-h-dvh bg-background" />;
  }

  if (!loggedIn && path === "/login") {
    return (
      <LoginForm onLogin={() => {
        window.history.replaceState(null, "", "/");
        setPath("/");
        setLoggedIn(true);
      }} />
    );
  }

  return (
    <>
      <RemoteControl />
      <main className="mx-auto w-[calc(100%-2rem)] max-w-[70rem] pt-2 pb-6 pl-20 font-sans md:w-[70%] md:pl-0">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button asChild variant="ghost" size="icon" className="w-auto px-2">
            <a href="/" aria-label="내비서 홈" onClick={(event) => handleNavigate(event, "/")}>
              <House className="size-7" aria-hidden="true" /> 내비서
            </a>
          </Button>
          <Button asChild variant="ghost" className="px-2">
            <a href="/titanic" onClick={(event) => handleNavigate(event, "/titanic")}>
              <img src={titanicIcon} alt="" aria-hidden="true" className="size-7 shrink-0 dark:invert" />
              타이타닉
            </a>
          </Button>
        </div>
        <div className="flex items-center gap-4">
          <UserRound className="size-7" aria-hidden="true" />
          {loggedIn ? (
            <Button variant="outline" onClick={() => setLoggedIn(false)}>로그아웃</Button>
          ) : (
            <Button asChild variant="outline">
              <a href="/login" onClick={(event) => handleNavigate(event, "/login")}>로그인</a>
            </Button>
          )}
        </div>
      </header>
      <div className="mx-auto my-8 flex h-16 items-center gap-2 rounded-2xl border border-current px-4 md:w-[69%]">
        <Search className="size-5 shrink-0" aria-hidden="true" />
        <input type="search" aria-label="검색" placeholder="search" disabled className="w-full min-w-0" />
      </div>
      <div
        aria-hidden="true"
        className="aspect-[9/1] min-h-16 border border-current"
        style={{
          backgroundImage: "linear-gradient(to top right, transparent calc(50% - .5px), currentColor 50%, transparent calc(50% + .5px)), linear-gradient(to bottom right, transparent calc(50% - .5px), currentColor 50%, transparent calc(50% + .5px))",
        }}
      />
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,11fr)_minmax(0,4fr)]">
        <section aria-label="메인 콘텐츠" className="flex h-[48vh] min-h-64 flex-col border border-current px-3">
          {loggedIn && <Chat />}

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <h4 style={{ margin: 0 }}>Quiz 01. 타이타닉호에 탄 승객은 총 몇 명인가요?</h4>

            <button
              type="button"
              style={{
                background: "transparent",
                border: "1px solid currentColor",
                color: "inherit",
                padding: "4px 8px",
                whiteSpace: "nowrap",
                cursor: "pointer",
              }}
            >
              정답 확인
            </button>
          </div>
        </section>
        <aside aria-labelledby="group-name" className="relative min-h-32 border border-current">
          <h2 id="group-name" className="absolute -top-3 left-4 bg-background px-1 text-sm">Group Name</h2>
        </aside>
      </div>
    </main>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<App />);