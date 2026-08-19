import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Account Intelligence Agent — CRM demo",
  description: "Demo prototyp AI Sales Co-Pilota nad CRM dátami. 100% fiktívne dáta.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sk">
      <body>
        <div className="demo-banner">
          Demo prototyp na 100% fiktívnych dátach (fiktívna firma Meridian Business Solutions). Nie je to reálny produkčný CRM systém.
        </div>
        <header className="app-header">
          <div className="app-header-inner">
            <span className="app-title">
              <span className="app-title-mark">◆</span> Account Intelligence Agent
              <span className="app-title-badge">CRM</span>
            </span>
            <nav className="app-nav">
              <Link href="/">Dashboard</Link>
              <Link href="/accounts">Účty</Link>
              <Link href="/risk-accounts">Rizikové účty</Link>
            </nav>
          </div>
        </header>
        <main className="app-main">{children}</main>
      </body>
    </html>
  );
}
