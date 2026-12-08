"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Play } from "lucide-react";
import PosterImage from "../catalog/PosterImage";
import {
  RatingPill,
  StatusPill,
  TypePill,
} from "../catalog/AnimeBadges";
import { getSeasonLabel } from "@/lib/anime-meta";
import { formatEpisodeCount } from "@/lib/format";

const AUTO_ADVANCE_MS = 8000;

export default function FeaturedHero({ items = [] }) {
  const [index, setIndex] = useState(0);
  const [cycle, setCycle] = useState(0);

  const goTo = useCallback(
    (offset) => {
      if (items.length < 2) return;
      setIndex((value) => (value + offset + items.length) % items.length);
      // Bump the cycle so the auto-advance timer restarts after a manual pick.
      setCycle((value) => value + 1);
    },
    [items.length],
  );

  useEffect(() => {
    if (items.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(
      () => setIndex((value) => (value + 1) % items.length),
      AUTO_ADVANCE_MS,
    );
    return () => window.clearInterval(timer);
  }, [items.length, cycle]);

  const featured = items[index];
  if (!featured) return null;

  const backdrop = featured.bannerUrl ?? featured.posterUrl;
  const seasonLabel = getSeasonLabel(featured.season);
  const episodeCount = formatEpisodeCount(featured.totalEpisodes);
  const genres = featured.genres.map((entry) => entry.genre);
  const watchEpisode = featured.episodes?.[0]?.number ?? null;
  const counter = `${String(index + 1).padStart(2, "0")} / ${String(
    items.length,
  ).padStart(2, "0")}`;

  return (
    <section className="relative overflow-hidden border-b border-white/5">
      <div key={featured.id} className="absolute inset-0 animate-fade-in">
        <PosterImage
          src={backdrop}
          alt=""
          priority={index === 0}
          sizes="100vw"
          className="opacity-60"
        />
        <div
          aria-hidden="true"
          className="absolute -left-1/4 top-0 h-full w-2/3 -skew-x-12 bg-gradient-to-r from-night-950 via-night-950/80 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-night-950/95 via-night-950/65 to-night-950/20"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-night-950 via-night-950/15 to-night-950/35"
        />
      </div>

      <div className="shell relative grid gap-12 py-16 pb-28 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:py-24 lg:pb-32">
        <div key={`${featured.id}-copy`} className="animate-fade-up">
          <p className="eyebrow">
            <span aria-hidden="true" className="h-px w-10 bg-gold-500/60" />
            <span className="text-gold-300">#{String(index + 1).padStart(2, "0")}</span>{" "}
            Spotlight{seasonLabel ? ` · ${seasonLabel}` : ""}
          </p>

          <h1 className="mt-6 max-w-3xl font-display text-4xl font-semibold leading-[1.02] tracking-tight sm:text-5xl lg:text-6xl">
            <span className="bg-gradient-to-br from-gold-100 via-gold-300 to-gold-600 bg-clip-text text-transparent">
              {featured.title}
            </span>
          </h1>
          {featured.nativeTitle ? (
            <p className="mt-3 text-sm tracking-[0.18em] text-ink-subtle">
              {featured.nativeTitle}
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <RatingPill rating={featured.rating} />
            <StatusPill status={featured.status} />
            <TypePill type={featured.type} />
            <span className="text-xs text-ink-muted">
              {[featured.releaseYear, episodeCount].filter(Boolean).join(" · ")}
            </span>
          </div>

          <p className="mt-6 line-clamp-4 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
            {featured.synopsis}
          </p>

          {genres.length ? (
            <div className="mt-6 flex flex-wrap gap-2">
              {genres.map((genre) => (
                <Link
                  key={genre.slug}
                  href={`/genres/${genre.slug}`}
                  className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-ink-muted transition hover:border-gold-500/40 hover:text-gold-200"
                >
                  {genre.name}
                </Link>
              ))}
            </div>
          ) : null}

          <div className="mt-9 flex flex-wrap items-center gap-3">
            {watchEpisode != null ? (
              <>
                <Link
                  href={`/watch/${featured.slug}?ep=${watchEpisode}`}
                  className="btn btn-gold"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Watch now
                </Link>
                <Link href={`/anime/${featured.slug}`} className="btn btn-outline">
                  Detail
                </Link>
              </>
            ) : (
              <Link href={`/anime/${featured.slug}`} className="btn btn-gold">
                Detail
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>

        <div className="relative hidden lg:block">
          <div
            aria-hidden="true"
            className="absolute -inset-8 rounded-[3rem] bg-gold-500/10 blur-3xl animate-drift"
          />
          <Link
            key={`${featured.id}-poster`}
            href={`/anime/${featured.slug}`}
            className="surface relative block rotate-2 overflow-hidden rounded-[2rem] p-2.5 transition duration-500 hover:rotate-0 hover:border-gold-500/40"
          >
            <div className="relative aspect-[2/3] overflow-hidden rounded-[1.5rem]">
              <PosterImage
                src={featured.posterUrl}
                alt={`${featured.title} poster`}
                priority
                sizes="(max-width: 1024px) 0px, 420px"
                className="animate-fade-in"
              />
            </div>
          </Link>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-6 z-10">
        <div className="shell flex items-center justify-between gap-4">
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.28em] text-ink-subtle">
            {counter}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => goTo(-1)}
              disabled={items.length < 2}
              aria-label="Previous spotlight"
              className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-night-950/70 text-ink-muted backdrop-blur transition hover:border-gold-500/40 hover:text-gold-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => goTo(1)}
              disabled={items.length < 2}
              aria-label="Next spotlight"
              className="grid h-10 w-10 place-items-center rounded-full border border-gold-500/40 bg-gold-500/10 text-gold-200 backdrop-blur transition hover:border-gold-500/60 hover:text-gold-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
