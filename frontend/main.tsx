import "./index.css";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Search } from "lucide-react";
import { LoginForm } from "./LoginForm";

function App() {
  const [page, setPage] = useState<"main" | "login">("main");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  if (page === "login") {
    return (
      <LoginForm
        onLogin={(email) => {
          setUserEmail(email);
          setPage("main");
        }}
        onBack={() => setPage("main")}
      />
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-white text-neutral-900">
      <header className="flex items-center justify-end gap-3 px-5 py-4 sm:px-8">
        {userEmail ? (
          <>
            <span className="text-sm text-neutral-600">{userEmail}</span>
            <button
              type="button"
              onClick={() => setUserEmail(null)}
              className="cursor-pointer rounded-lg border border-neutral-800 bg-white px-5 py-1.5 text-sm font-medium text-neutral-900 shadow-xs transition-colors hover:bg-neutral-50"
            >
              로그아웃
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setPage("login")}
            className="cursor-pointer rounded-lg border border-neutral-800 bg-white px-6 py-1.5 text-sm font-medium text-neutral-900 shadow-xs transition-colors hover:bg-neutral-50"
          >
            로그인
          </button>
        )}
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 pb-16">
        <div
          aria-label="메인 이미지 영역"
          className="relative aspect-square w-56 border border-neutral-800 bg-white sm:w-64"
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="h-full w-full"
          >
            <line
              x1="0"
              y1="0"
              x2="100"
              y2="100"
              stroke="#262626"
              strokeWidth="0.75"
            />
            <line
              x1="100"
              y1="0"
              x2="0"
              y2="100"
              stroke="#262626"
              strokeWidth="0.75"
            />
          </svg>
        </div>

        <form
          onSubmit={(event) => event.preventDefault()}
          className="mt-14 w-full max-w-md sm:mt-16"
        >
          <div className="flex items-center gap-2.5 rounded-xl border border-neutral-800 bg-white px-4 py-2.5 shadow-xs focus-within:ring-2 focus-within:ring-neutral-900/15">
            <Search
              aria-hidden="true"
              className="size-4 shrink-0 text-neutral-700"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="search"
              aria-label="search"
              className="w-full min-w-0 bg-transparent text-sm text-neutral-900 outline-none placeholder:text-neutral-500"
            />
          </div>
        </form>

        <div
          aria-label="컨텐츠 영역"
          className="mt-6 h-70 w-full max-w-md rounded-xl border border-neutral-800 bg-white shadow-xs sm:mt-8 sm:h-56"
        >
          <h4> Quiz 01: 타이타닉에 승객은 총 몇명인가? </h4>
          <button
            type="button"
            className="cursor-pointer border border-neutral-800 bg-white px-6 py-1.5 text-sm font-medium text-neutral-900 shadow-xs transition-colors hover:bg-neutral-50"
          >
            정답 확인
          </button>
        </div>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);