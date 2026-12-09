import "./index.css";
import { type MouseEvent, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Search } from "lucide-react";
import { LoginForm } from "./LoginForm";
import { Chat } from "./Chat";
import { Navigation } from "./Navigation";
import { SajuSection } from "./SajuSection";
import { TitanicSection } from "./TitanicSection";
import titanicHero from "./assets/titanic-hero.jpg";

function App() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [path, setPath] = useState(window.location.pathname);
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    try {
      return window.localStorage.getItem("theme") === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    try {
      window.localStorage.setItem("theme", theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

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

  const renderPage = () => {
    if (path === "/titanic") {
      return (
        <main className="mx-auto w-[calc(100%-2rem)] max-w-[70rem] flex-1 pt-4 pb-6 pl-20 md:w-[70%] md:pl-0">
          <section aria-label="타이타닉 히어로" className="overflow-hidden rounded-2xl border border-current">
            <img
              src={titanicHero}
              alt="RMS 타이타닉"
              className="block max-h-[70vh] w-full object-cover object-center"
            />
          </section>
          <TitanicSection />
        </main>
      );
    }

    if (path === "/saju") {
      return (
        <main className="mx-auto w-[calc(100%-2rem)] max-w-[70rem] flex-1 pt-4 pb-6 pl-20 md:w-[70%] md:pl-0">
          <SajuSection />
        </main>
      );
    }

    if (!loggedIn && path === "/login") {
      return (
        <LoginForm
          onLogin={() => {
            window.history.replaceState(null, "", "/");
            setPath("/");
            setLoggedIn(true);
          }}
        />
      );
    }

    return (
      <main className="mx-auto w-[calc(100%-2rem)] max-w-[70rem] flex-1 pb-6 pl-20 md:w-[70%] md:pl-0">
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
          </section>
          <aside aria-labelledby="group-name" className="relative min-h-32 border border-current">
            <h2 id="group-name" className="absolute -top-3 left-4 bg-background px-1 text-sm">Group Name</h2>
          </aside>
        </div>
      </main>
    );
  };

  return (
    <div className="flex min-h-dvh flex-col bg-background font-sans">
      <Navigation
        currentPath={path}
        loggedIn={loggedIn}
        theme={theme}
        onLogout={() => setLoggedIn(false)}
        onNavigate={handleNavigate}
        onToggleTheme={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
      />
      {renderPage()}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);