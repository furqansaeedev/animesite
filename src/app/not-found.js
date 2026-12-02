import Link from "next/link";

export default function NotFound() {
  return (
    <main className="hero-aurora relative flex min-h-dvh items-center justify-center overflow-hidden px-6 py-20">
      <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-60" />

      <div className="relative max-w-lg text-center">
        <p className="text-[0.62rem] font-semibold uppercase tracking-[0.4em] text-gold-400/80">
          AIME
        </p>
        <h1 className="mt-6 font-display text-6xl font-semibold tracking-tight sm:text-7xl">
          404
        </h1>
        <p className="mt-4 text-lg text-ink">
          This page isn&apos;t available right now.
        </p>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
          The address you followed doesn&apos;t match a page in the current AIME
          build. It may arrive in an upcoming development phase.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn btn-gold">
            Back to home
          </Link>
          <Link href="/series" className="btn btn-outline">
            Browse catalog
          </Link>
        </div>
      </div>
    </main>
  );
}
