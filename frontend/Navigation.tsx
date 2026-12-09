import type { MouseEvent } from "react";
import { House, Moon, Sun, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RemoteControl } from "./RemoteControl";
import titanicIcon from "./assets/titanic-icon.png";

type NavigationProps = {
  currentPath: string;
  loggedIn: boolean;
  theme: "dark" | "light";
  onLogout: () => void;
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, targetPath: string) => void;
  onToggleTheme: () => void;
};

export function Navigation({
  currentPath,
  loggedIn,
  theme,
  onLogout,
  onNavigate,
  onToggleTheme,
}: NavigationProps) {
  return (
    <>
      <RemoteControl />
      <header className="mx-auto flex w-[calc(100%-2rem)] max-w-[70rem] items-center justify-between py-2 pl-20 font-sans md:w-[70%] md:pl-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 md:gap-x-4">
          <Button asChild variant="ghost" size="icon" className="w-auto px-2">
            <a
              href="/"
              aria-label="내비서 홈"
              aria-current={currentPath === "/" ? "page" : undefined}
              onClick={(event) => onNavigate(event, "/")}
            >
              <House className="size-7" aria-hidden="true" /> 내비서
            </a>
          </Button>
          <Button asChild variant="ghost" className="px-2">
            <a
              href="/titanic"
              aria-current={currentPath === "/titanic" ? "page" : undefined}
              onClick={(event) => onNavigate(event, "/titanic")}
            >
              <img src={titanicIcon} alt="" aria-hidden="true" className="size-7 shrink-0 dark:invert" />
              타이타닉
            </a>
          </Button>
          <Button asChild variant="ghost" className="px-2">
            <a
              href="/saju"
              aria-current={currentPath === "/saju" ? "page" : undefined}
              onClick={(event) => onNavigate(event, "/saju")}
            >
              <span aria-hidden="true" className="text-[1.75rem] leading-none">☯︎</span>
              사주풀이
            </a>
          </Button>
        </div>
        <div className="flex items-center gap-3">
          <UserRound className="size-7" aria-hidden="true" />
          {loggedIn ? (
            <Button variant="outline" onClick={onLogout}>로그아웃</Button>
          ) : (
            <Button asChild variant="outline">
              <a
                href="/login"
                aria-current={currentPath === "/login" ? "page" : undefined}
                onClick={(event) => onNavigate(event, "/login")}
              >
                로그인
              </a>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "라이트 모드로 전환" : "다크 모드로 전환"}
            title={theme === "dark" ? "라이트 모드로 전환" : "다크 모드로 전환"}
            className="size-9 cursor-pointer rounded-xl"
          >
            {theme === "dark" ? (
              <Sun className="size-4.5" aria-hidden="true" />
            ) : (
              <Moon className="size-4.5" aria-hidden="true" />
            )}
          </Button>
        </div>
      </header>
    </>
  );
}
