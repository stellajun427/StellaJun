import Image from "next/image";
import Link from "next/link";
import { Grid2X2, House, KeyRound, Moon, Shield, Sofa, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ADMIN_TEAM, WORKSHOP_PATH, loginLabel, type SessionUser } from "@/lib/app-store";
import { PasswordDialog } from "./PasswordDialog";
import titanicIcon from "./assets/ship-icon.svg";
import loginIcon from "./assets/login-icon.svg";
import sajuIcon from "./assets/saju-icon.svg";

type NavigationProps = {
  currentPath: string;
  loggedIn: boolean;
  user: SessionUser | null;
  theme: "dark" | "light";
  onLogout: () => void;
  onToggleTheme: () => void;
};

const itemStyle = "flex cursor-pointer flex-col items-center gap-2 rounded-xl pt-4 pb-2 text-xs font-semibold hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring";

export function Navigation({
  currentPath,
  loggedIn,
  user,
  theme,
  onLogout,
  onToggleTheme,
}: NavigationProps) {
  const [open, setOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (!menu.current?.contains(event.target as Node)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  const accountIcon = <Image src={loginIcon} alt="" loading="eager" width={32} height={32} />;

  return (
    <header className="mx-auto flex w-[calc(100%-2rem)] max-w-[70rem] items-center justify-between py-2 font-sans md:w-[70%]">
      <Button asChild variant="ghost" size="icon" className="w-auto px-2">
        <Link href="/" aria-label="StellaJun 홈" aria-current={currentPath === "/" ? "page" : undefined}>
          <House className="size-7" aria-hidden="true" /> StellaJun
        </Link>
      </Button>
      <div className="flex items-center gap-1">
        {loggedIn && (
          <p className="mr-2 flex flex-col items-end text-xs leading-tight">
            <span className="font-semibold">{loginLabel(user)}</span>
            {user?.name && (
              <span className="text-muted-foreground">
                {user.name}
                {user.topic && ` · ${user.topic}`}
              </span>
            )}
          </p>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? "라이트 모드로 전환" : "다크 모드로 전환"}
          title={theme === "dark" ? "라이트 모드로 전환" : "다크 모드로 전환"}
          className="cursor-pointer rounded-xl"
        >
          {theme === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
        </Button>
        <div
          ref={menu}
          className="relative z-30"
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
          }}
        >
          <Button
            ref={trigger}
            type="button"
            variant="ghost"
            size="icon"
            className="cursor-pointer rounded-xl"
            aria-label="서비스 메뉴"
            aria-expanded={open}
            aria-controls="service-links"
            onClick={() => setOpen(!open)}
          >
            <Grid2X2 aria-hidden="true" />
          </Button>
          <nav
            id="service-links"
            aria-label="서비스 바로가기"
            hidden={!open}
            className="absolute top-full -right-2 mt-3.5 grid w-[min(21rem,calc(100vw-1rem))] grid-cols-3 rounded-2xl border border-slate-200 bg-[#f8f8f8] py-1.5 text-neutral-800 shadow-md dark:border-border dark:bg-card dark:text-card-foreground"
            onClick={() => setOpen(false)}
          >
            {loggedIn ? (
              <button type="button" className={itemStyle} onClick={onLogout}>
                {accountIcon}로그아웃
              </button>
            ) : (
              <Link href="/login" className={itemStyle} aria-current={currentPath === "/login" ? "page" : undefined}>
                {accountIcon}로그인
              </Link>
            )}
            <Link href="/features" className={itemStyle} aria-current={currentPath === "/features" ? "page" : undefined}>
              <Image src={titanicIcon} alt="" loading="eager" width={32} height={32} />
              피처 작업
            </Link>
            <Link href="/saju" className={itemStyle} aria-current={currentPath === "/saju" ? "page" : undefined}>
              <Image src={sajuIcon} alt="" loading="eager" width={32} height={32} />
              재미사주
            </Link>
            {loggedIn && (
              <>
                {(user?.isAdmin || user?.team === ADMIN_TEAM) && (
                  <Link href={WORKSHOP_PATH} className={itemStyle} aria-current={currentPath === WORKSHOP_PATH ? "page" : undefined}>
                    <Sofa className="size-8" aria-hidden="true" />
                    라운지
                  </Link>
                )}
                {user?.isAdmin && (
                  <Link href="/admin" className={itemStyle} aria-current={currentPath === "/admin" ? "page" : undefined}>
                    <Shield className="size-8" aria-hidden="true" />
                    관리실
                  </Link>
                )}
                {user?.email && (
                  <button type="button" className={itemStyle} onClick={() => setPasswordOpen(true)}>
                    <KeyRound className="size-8" aria-hidden="true" />
                    비밀번호 변경
                  </button>
                )}
              </>
            )}
          </nav>
          {user?.email && <PasswordDialog email={user.email} open={passwordOpen} onOpenChange={setPasswordOpen} />}
        </div>
      </div>
    </header>
  );
}
