"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({ error, retry }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="hero-aurora relative flex min-h-dvh items-center justify-center overflow-hidden px-6 py-20">
      <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-60" />

      <div className="relative max-w-lg text-center">
        <p className="text-[0.62rem] font-semibold uppercase tracking-[0.4em] text-gold-400/80">
          AIME
        </p>
        <h1 className="mt-6 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
          Something went wrong
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ink-muted">
          This page hit an unexpected error. Try again, or head back home and
          keep browsing.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => retry()} className="btn btn-gold">
            Try again
          </button>
          <Link href="/" className="btn btn-outline">
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
