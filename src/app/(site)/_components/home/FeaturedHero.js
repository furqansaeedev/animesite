"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Play } from "lucide-react";
import PosterImage from "../catalog/PosterImage";
import SiteMoon from "@/app/_components/SiteMoon";
import {
  RatingPill,
  StatusPill,
  TypePill,
} from "../catalog/AnimeBadges";
import { getSeasonLabel } from "@/lib/anime-meta";
import { formatEpisodeCount } from "@/lib/format";

const AUTO_ADVANCE_MS = 4000;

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

  const seasonLabel = getSeasonLabel(featured.season);
  const episodeCount = formatEpisodeCount(featured.totalEpisodes);
  const genres = featured.genres.map((entry) => entry.genre);
  const watchEpisode = featured.episodes?.[0]?.number ?? null;
  const counter = `${String(index + 1).padStart(2, "0")} / ${String(
    items.length,
  ).padStart(2, "0")}`;

  return (
    <section className="relative overflow-hidden border-b border-white/5">
      {/* Every slide stays mounted so switching crossfades between two loaded
          images instead of unmounting to a blank backdrop. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {items.map((item, itemIndex) => (
          <div
            key={item.id}
            className={`absolute inset-0 transition-opacity duration-700 ease-out ${
              itemIndex === index ? "opacity-100" : "opacity-0"
            }`}
          >
            <div
              className={`absolute inset-0 overflow-hidden ${
                itemIndex === index ? "animate-hero-zoom" : ""
              }`}
            >
              <PosterImage
                src={item.bannerUrl ?? item.posterUrl}
                alt=""
                priority={itemIndex === 0}
                sizes="100vw"
                className="opacity-70"
              />
            </div>
          </div>
        ))}
      </div>

      {/* Static overlays live outside the slide layers so gradients, glow, and
          dots never blink during a transition. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-r from-night-950/95 via-night-950/60 to-night-950/10" />
        <div className="absolute inset-0 bg-gradient-to-t from-night-950 via-night-950/10 to-night-950/20" />
        <div className="hero-glow absolute left-1/2 top-0 h-72 w-72 -translate-x-1/2 rounded-full blur-3xl lg:hidden" />
        <div className="hero-glow absolute -top-40 right-[-6%] hidden h-[36rem] w-[36rem] rounded-full blur-3xl lg:block" />
        <div className="hero-dots absolute inset-0 hidden lg:block" />
      </div>

      {/* Above the slide backdrops and gradients, below the hero content. */}
      <SiteMoon
        sizes="(min-width: 1280px) 144px, (min-width: 1024px) 128px, (min-width: 640px) 80px, 64px"
        className="hero-moon absolute right-6 top-1 h-16 w-16 sm:right-10 sm:h-20 sm:w-20 lg:left-[58%] lg:right-auto lg:top-8 lg:h-32 lg:w-32 xl:left-[62%] xl:h-36 xl:w-36"
      />

      <div className="shell relative pb-28 pt-14 lg:hidden">
        <div className="animate-fade-up relative overflow-hidden rounded-3xl border border-gold-500/25 bg-night-950/70 p-5 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)] backdrop-blur-xl">
          <p className="eyebrow">
            <span aria-hidden="true" className="h-px w-8 bg-gold-500/60" />
            <span className="text-gold-300">#{String(index + 1).padStart(2, "0")}</span>{" "}
            Spotlight{seasonLabel ? ` · ${seasonLabel}` : ""}
          </p>

          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_6rem] gap-4 sm:grid-cols-[minmax(0,1fr)_7.5rem]">
            <div className="grid min-w-0">
              {items.map((item, itemIndex) => {
                const active = itemIndex === index;
                const itemEpisode = item.episodes?.[0]?.number ?? null;
                const itemEpisodeCount = formatEpisodeCount(item.totalEpisodes);

                return (
                  <div
                    key={item.id}
                    aria-hidden={active ? undefined : "true"}
                    className={`col-start-1 row-start-1 min-w-0 ${
                      active ? "animate-fade-up" : "invisible"
                    }`}
                  >
                    <h1 className="font-display text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
                      <span className="bg-gradient-to-br from-gold-100 via-gold-300 to-gold-600 bg-clip-text text-transparent">
                        {item.title}
                      </span>
                    </h1>
                    {item.nativeTitle ? (
                      <p className="mt-2 text-[0.7rem] tracking-[0.16em] text-ink-subtle">
                        {item.nativeTitle}
                      </p>
                    ) : null}

                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <RatingPill rating={item.rating} />
                      <StatusPill status={item.status} />
                      <TypePill type={item.type} />
                    </div>
                    <p className="mt-2 text-[0.68rem] text-ink-muted">
                      {[item.releaseYear, itemEpisodeCount].filter(Boolean).join(" · ")}
                    </p>

                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink-muted">
                      {item.synopsis}
                    </p>

                    <div className="mt-4">
                      {itemEpisode != null ? (
                        <Link
                          href={`/watch/${item.slug}?ep=${itemEpisode}`}
                          className="btn btn-gold w-full"
                        >
                          <Play className="h-4 w-4" aria-hidden="true" />
                          Watch now
                        </Link>
                      ) : (
                        <Link href={`/anime/${item.slug}`} className="btn btn-gold w-full">
                          Detail
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <Link
              href={`/anime/${featured.slug}`}
              className="relative block self-start overflow-hidden rounded-2xl border border-gold-500/40 bg-night-950/50 shadow-gold-glow"
            >
              <div className="relative aspect-[2/3] overflow-hidden">
                {items.map((item, itemIndex) => (
                  <div
                    key={item.id}
                    className={`absolute inset-0 transition-opacity duration-500 ${
                      itemIndex === index ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    <PosterImage
                      src={item.posterUrl}
                      alt={itemIndex === index ? `${item.title} poster` : ""}
                      priority={itemIndex === 0}
                      sizes="160px"
                    />
                  </div>
                ))}
              </div>
            </Link>
          </div>
        </div>
      </div>

      <div className="shell relative hidden gap-12 py-16 pb-28 lg:grid lg:min-h-[30rem] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center lg:gap-16 lg:py-24 lg:pb-32">
        <div key={`${featured.id}-copy`} className="animate-fade-up min-w-0">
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

        <div className="relative ml-auto w-full max-w-[340px]">
          <div
            aria-hidden="true"
            className="animate-drift pointer-events-none absolute -inset-10 rounded-[3rem] bg-gold-500/15 blur-3xl"
          />
          <Link
            href={`/anime/${featured.slug}`}
            className="relative block overflow-hidden rounded-[1.6rem] border border-gold-500/35 bg-surface/30 p-2 shadow-gold-glow transition duration-500 hover:border-gold-400/60"
          >
            <div className="relative aspect-[2/3] overflow-hidden rounded-[1.15rem]">
              {items.map((item, itemIndex) => (
                <div
                  key={item.id}
                  className={`absolute inset-0 transition-opacity duration-500 ${
                    itemIndex === index ? "opacity-100" : "opacity-0"
                  }`}
                >
                  <PosterImage
                    src={item.posterUrl}
                    alt={itemIndex === index ? `${item.title} poster` : ""}
                    priority={itemIndex === 0}
                    sizes="(max-width: 1024px) 0px, 420px"
                  />
                </div>
              ))}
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
              className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-night-950/70 text-ink-muted backdrop-blur transition hover:border-gold-500/40 hover:bg-gold-500/5 hover:text-gold-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
