import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import PosterImage from "../catalog/PosterImage";
import {
  RatingPill,
  StatusPill,
  TypePill,
} from "../catalog/AnimeBadges";
import { getSeasonLabel } from "@/lib/anime-meta";
import { formatEpisodeCount } from "@/lib/format";

export default function FeaturedHero({ items }) {
  const [featured, ...moreFeatured] = items;
  const backdrop = featured.bannerUrl ?? featured.posterUrl;
  const seasonLabel = getSeasonLabel(featured.season);
  const episodeCount = formatEpisodeCount(featured.totalEpisodes);
  const genres = featured.genres.map((entry) => entry.genre);
  const watchEpisode = featured.episodes?.[0]?.number ?? null;

  return (
    <section className="relative overflow-hidden border-b border-white/5">
      <div className="absolute inset-0">
        <PosterImage
          src={backdrop}
          alt=""
          priority
          sizes="100vw"
          className="opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-night-950 via-night-950/85 to-night-950/40"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-night-950 via-night-950/30 to-night-950/70"
        />
      </div>

      <div className="shell relative grid gap-12 py-16 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:py-24">
        <div className="animate-fade-up">
          <p className="eyebrow">
            <span aria-hidden="true" className="h-px w-10 bg-gold-500/60" />
            Featured{seasonLabel ? ` · ${seasonLabel}` : ""}
          </p>

          <h1 className="mt-6 max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
            {featured.title}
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
                  View details
                </Link>
              </>
            ) : (
              <>
                <Link href={`/anime/${featured.slug}`} className="btn btn-gold">
                  View details
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/series" className="btn btn-outline">
                  Browse all anime
                </Link>
              </>
            )}
          </div>

          {moreFeatured.length ? (
            <div className="mt-12 border-t border-white/10 pt-6">
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.28em] text-ink-subtle">
                More featured
              </p>
              <div className="rail mt-4">
                {moreFeatured.map((anime) => (
                  <Link
                    key={anime.id}
                    href={`/anime/${anime.slug}`}
                    className="group flex w-48 shrink-0 snap-start items-center gap-3"
                  >
                    <span className="relative block h-16 w-12 shrink-0 overflow-hidden rounded-lg border border-white/10">
                      <PosterImage
                        src={anime.posterUrl}
                        alt={`${anime.title} poster`}
                        sizes="48px"
                      />
                    </span>
                    <span>
                      <span className="line-clamp-2 block text-xs font-semibold text-ink transition group-hover:text-gold-200">
                        {anime.title}
                      </span>
                      <span className="mt-1 block text-[0.66rem] text-ink-subtle">
                        {anime.releaseYear ?? "Year TBA"}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <div className="relative hidden lg:block">
          <div
            aria-hidden="true"
            className="absolute -inset-8 rounded-[3rem] bg-gold-500/10 blur-3xl animate-drift"
          />
          <Link
            href={`/anime/${featured.slug}`}
            className="surface relative block overflow-hidden rounded-[2rem] p-2.5 transition duration-500 hover:border-gold-500/40"
          >
            <div className="relative aspect-[2/3] overflow-hidden rounded-[1.5rem]">
              <PosterImage
                src={featured.posterUrl}
                alt={`${featured.title} poster`}
                priority
                sizes="(max-width: 1024px) 0px, 420px"
              />
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
