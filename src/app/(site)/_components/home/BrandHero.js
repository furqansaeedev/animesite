import Link from "next/link";
import { ArrowRight } from "lucide-react";

const HIGHLIGHTS = [
  { label: "Catalog", copy: "Browse, filter and sort" },
  { label: "Account", copy: "Watchlist, history, progress" },
  { label: "Schedule", copy: "Weekly release calendar" },
];

export default function BrandHero({ isAuthenticated = false }) {
  return (
    <section className="relative overflow-hidden hero-aurora">
      <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-70" />
      <div
        aria-hidden="true"
        className="absolute -left-32 top-24 h-72 w-72 rounded-full bg-gold-500/10 blur-3xl animate-drift"
      />
      <div
        aria-hidden="true"
        className="absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-midnight-600/30 blur-3xl"
      />

      <div className="shell relative grid gap-16 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-28">
        <div className="animate-fade-up">
          <p className="eyebrow">
            <span aria-hidden="true" className="h-px w-10 bg-gold-500/60" />
            Curated anime, cinematic by design
          </p>
          <h1 className="mt-7 max-w-2xl text-4xl font-semibold leading-[1.06] tracking-tight sm:text-5xl lg:text-6xl">
            Every story has a{" "}
            <span className="gold-text">golden hour</span>.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
            AIME is a premium home for anime discovery — a considered catalog, a
            weekly release schedule, and collections that follow you from one
            episode to the next.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Link href="/series" className="btn btn-gold">
              Browse the catalog
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href={isAuthenticated ? "/profile" : "/register"}
              className="btn btn-outline"
            >
              {isAuthenticated ? "Your profile" : "Create your account"}
            </Link>
          </div>

          <dl className="mt-14 grid max-w-lg gap-6 border-t border-white/5 pt-8 sm:grid-cols-3">
            {HIGHLIGHTS.map((highlight) => (
              <div key={highlight.label}>
                <dt className="text-[0.62rem] font-semibold uppercase tracking-[0.28em] text-ink-subtle">
                  {highlight.label}
                </dt>
                <dd className="mt-2 text-sm text-ink">{highlight.copy}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative hidden lg:block">
          <div
            aria-hidden="true"
            className="absolute -inset-10 rounded-[3rem] bg-gold-500/10 blur-3xl animate-drift"
          />
          <div className="surface relative overflow-hidden p-3">
            <div className="relative aspect-[4/5] overflow-hidden rounded-xl border border-white/5 hero-aurora">
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-grid opacity-60"
              />
              <div className="relative flex h-full flex-col justify-between p-7">
                <div className="flex items-center justify-between text-[0.6rem] font-semibold uppercase tracking-[0.32em] text-ink-subtle">
                  <span>AIME</span>
                  <span>Cinematic anime</span>
                </div>

                <div className="text-center">
                  <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-gold-500/40 bg-gold-500/10 shadow-gold-glow">
                    <span className="h-6 w-6 rotate-45 rounded-[3px] bg-gradient-to-br from-gold-200 to-gold-500" />
                  </span>
                  <p className="gold-text mt-6 font-display text-2xl tracking-[0.3em]">
                    AIME
                  </p>
                  <p className="mt-3 text-sm text-ink-muted">
                    Midnight navy. Gold light. Anime.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  {["Watchlist", "History", "Alerts"].map((label) => (
                    <div
                      key={label}
                      className="rounded-lg border border-white/5 bg-white/[0.03] px-2 py-2.5 text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-ink-subtle"
                    >
                      {label}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
