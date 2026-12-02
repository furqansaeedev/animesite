import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function AuthLayout({ children }) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-44 left-1/2 h-[38rem] w-[38rem] -translate-x-1/2 rounded-full bg-gold-500/[0.07] blur-3xl" />
        <div className="absolute -right-40 bottom-0 h-[30rem] w-[30rem] rounded-full bg-midnight-600/20 blur-3xl" />
        <div className="bg-grid absolute inset-0 opacity-60" />
      </div>

      <header className="shell relative z-10 flex h-20 items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5"
          aria-label="AIME home"
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl border border-gold-500/40 bg-gradient-to-br from-gold-500/20 to-transparent">
            <span className="h-2.5 w-2.5 rotate-45 rounded-[2px] bg-gradient-to-br from-gold-200 to-gold-500" />
          </span>
          <span className="gold-text font-display text-lg font-semibold tracking-[0.28em]">
            AIME
          </span>
        </Link>
        <Link href="/" className="menu-item w-auto text-sm">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to site
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        {children}
      </main>

      <footer className="relative z-10 pb-8 text-center text-[0.68rem] uppercase tracking-[0.3em] text-ink-subtle">
        Anime, curated cinematically
      </footer>
    </div>
  );
}
