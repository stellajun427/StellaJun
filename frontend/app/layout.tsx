import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../index.css";
import { Footer } from "../Footer";
import { AppShell } from "./AppShell";

export const metadata: Metadata = {
  icons: { icon: "/logo/logo.png" },
  title: "StellaJun",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className="dark">
      <body>
        <AppShell>
          {children}
          <Footer />
        </AppShell>
      </body>
    </html>
  );
}
