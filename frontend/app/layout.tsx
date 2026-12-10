import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../index.css";
import { AppShell } from "./AppShell";

export const metadata: Metadata = {
  icons: { icon: "/logo/logo.png" },
  title: "내비서",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className="dark">
      <body><AppShell>{children}</AppShell></body>
    </html>
  );
}
