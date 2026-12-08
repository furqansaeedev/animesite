import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Clapperboard,
  Play,
  Star,
} from "lucide-react";
import AnimeCard from "../../_components/catalog/AnimeCard";
import PosterImage from "../../_components/catalog/PosterImage";
import {
  RatingPill,
  StatusPill,
  TypePill,
} from "../../_components/catalog/AnimeBadges";
import EmptyState from "../../_components/catalog/EmptyState";
import { PageSkeleton } from "../../_components/catalog/Skeletons";
import WatchlistButton from "./WatchlistButton";
import ReviewsSection from "./_components/ReviewsSection";
import {
  ANIME_RELATION_LABELS,
  ANIME_STATUS_LABELS,
  ANIME_TYPE_LABELS,
  MEDIA_QUALITY_LABELS,
  WEEKDAY_LABELS,
  getSeasonLabel,
} from "@/lib/anime-meta";
import { getAnimeDetails, getWatchlistEntry } from "@/lib/catalog";
import { getAnimeReviews } from "@/lib/reviews";
import { getCurrentUser } from "@/lib/getCurrentUser";
import { getPrisma } from "@/lib/prisma";
import {
  formatDate,
  formatDuration,
  formatEpisodeCount,
  formatRating,
  formatUtcDate,
} from "@/lib/format";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const anime = await getPrisma().anime.findFirst({
    where: { slug, isPublished: true },
    select: { title: true, synopsis: true, posterUrl: true },
  });

  if (!anime) {
    return {
      title: "Anime not found",
      robots: { index: false, follow: false },
    };
  }

  const description =
    anime.synopsis.length > 160
      ? `${anime.synopsis.slice(0, 157)}…`
      : anime.synopsis;

  return {
    title: anime.title,
    description,
    openGraph: {
      title: anime.title,
      description,
      images: [{ url: anime.posterUrl, alt: `${anime.title} poster` }],
    },
    twitter: {
      card: "summary_large_image",
      title: anime.title,
      description,
      images: [anime.posterUrl],
    },
  };
}

function InfoRow({ label, value }) {
  if (!value) return null;

  return (
    <div className="flex items-start justify-between gap-4 border-b border-white/5 py-2.5 last:border-0">
      <dt className="text-[0.66rem] font-semibold uppercase tracking-[0.18em] text-ink-subtle">
        {label}
      </dt>
      <dd className="text-right text-sm text-ink">{value}</dd>
    </div>
  );
}

async function AnimeDetail({ params }) {
  const { slug } = await params;
  const prisma = getPrisma();
  const anime = await getAnimeDetails(prisma, slug);

  if (!anime) notFound();

  const user = await getCurrentUser();
  const [saved, reviews] = await Promise.all([
    user
      ? getWatchlistEntry(prisma, user.id, anime.id).then(Boolean)
      : false,
    getAnimeReviews(prisma, anime.id, user?.id ?? null),
  ]);

  const backdrop = anime.bannerUrl ?? anime.posterUrl;
  const genres = anime.genres.map((entry) => entry.genre);
  const rating = formatRating(anime.rating);
  const seasonLabel = getSeasonLabel(anime.season);
  const publishedEpisodes = anime.episodes.length;
  const episodeCount = formatEpisodeCount(
    anime.totalEpisodes ?? publishedEpisodes,
  );
  const episodeCountLabel =
    anime.totalEpisodes && publishedEpisodes
      ? `${publishedEpisodes} of ${anime.totalEpisodes} published`
      : formatEpisodeCount(publishedEpisodes);

  const now = new Date();
  const watchNowEpisode = [...anime.episodes]
    .reverse()
    .find(
      (episode) =>
        (!episode.airDate || new Date(episode.airDate) <= now) &&
        episode.mediaAssets.some(
          (asset) => asset.kind === "HLS" || asset.kind === "MP4",
        ),
    );

  const schedule = anime.releaseSchedule;
  const scheduledNext =
    schedule?.isActive &&
    schedule.nextEpisodeNumber &&
    !anime.episodes.some(
      (episode) => episode.number === schedule.nextEpisodeNumber,
    )
      ? schedule
      : null;

  return (
    <div>
      <section className="relative overflow-hidden border-b border-white/5 bg-night-950">
        <div
          aria-hidden="true"
          className="hero-glow pointer-events-none absolute -top-40 right-[-20%] h-[26rem] w-[26rem] rounded-full blur-3xl lg:-top-48 lg:right-[-6%] lg:h-[38rem] lg:w-[38rem]"
        />

        <div className="shell relative pb-12 pt-10 lg:pb-16 lg:pt-14">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-ink-subtle transition hover:text-gold-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to home
          </Link>

          <div className="mt-6 flex animate-fade-up flex-col items-center text-center">
            <div className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-white/10 shadow-card">
              <div className="relative aspect-[16/9] sm:aspect-[21/9]">
                <PosterImage
                  src={backdrop}
                  alt=""
                  priority
                  sizes="(max-width: 1024px) 100vw, 896px"
                  className="opacity-90"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-night-950/85 via-night-950/10 to-transparent"
                />
              </div>
            </div>

            <div className="relative -mt-14 w-32 sm:-mt-16 sm:w-40 lg:-mt-20 lg:w-48">
              <div className="surface overflow-hidden rounded-2xl p-2 shadow-gold-glow">
                <div className="relative aspect-[2/3] overflow-hidden rounded-xl">
                  <PosterImage
                    src={anime.posterUrl}
                    alt={`${anime.title} poster`}
                    priority
                    sizes="(max-width: 640px) 128px, (max-width: 1024px) 160px, 192px"
                  />
                </div>
              </div>
            </div>

            <h1 className="mt-5 max-w-3xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              {anime.title}
            </h1>
            {anime.nativeTitle ? (
              <p className="mt-2 text-sm tracking-[0.18em] text-ink-subtle">
                {anime.nativeTitle}
              </p>
            ) : null}

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <RatingPill rating={anime.rating} />
              <StatusPill status={anime.status} />
              <TypePill type={anime.type} />
              <span className="text-xs text-ink-muted">
                {[anime.releaseYear, episodeCount].filter(Boolean).join(" · ")}
              </span>
            </div>

            <div className="mt-7 flex w-full max-w-xl flex-col gap-3">
              {watchNowEpisode ? (
                <Link
                  href={`/watch/${anime.slug}?ep=${watchNowEpisode.number}`}
                  className="btn btn-gold w-full"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Watch now
                </Link>
              ) : null}
              <div className="flex w-full flex-col gap-3 sm:flex-row">
                <div className="flex-1 [&>button]:w-full">
                  <WatchlistButton
                    animeId={anime.id}
                    title={anime.title}
                    initialSaved={saved}
                    isAuthenticated={Boolean(user)}
                    callbackUrl={`/anime/${anime.slug}`}
                    variant={watchNowEpisode ? "outline" : "primary"}
                  />
                </div>
                <Link href="#episodes" className="btn btn-outline flex-1">
                  <Clapperboard className="h-4 w-4" aria-hidden="true" />
                  Episodes
                </Link>
              </div>
            </div>

            <p className="mt-6 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-ink-muted sm:text-base">
              {anime.synopsis}
            </p>

            {genres.length ? (
              <div className="mt-5 flex flex-wrap justify-center gap-2">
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
          </div>
        </div>
      </section>

      <div className="shell grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_320px] lg:py-16">
        <div className="space-y-14">
          <section id="episodes" className="scroll-mt-24">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="font-display text-xl font-semibold text-ink sm:text-2xl">
                Episodes
              </h2>
              {publishedEpisodes ? (
                <p className="text-xs uppercase tracking-[0.2em] text-ink-subtle">
                  {episodeCountLabel}
                </p>
              ) : null}
            </div>

            {publishedEpisodes ? (
              <ol className="mt-5 divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/5 bg-surface/60">
                {anime.episodes.map((episode) => {
                  const qualities = [
                    ...new Set(
                      episode.mediaAssets
                        .map((asset) => MEDIA_QUALITY_LABELS[asset.quality])
                        .filter(Boolean),
                    ),
                  ];
                  const duration = formatDuration(episode.durationSeconds);
                  const upcoming =
                    episode.airDate && new Date(episode.airDate) > new Date();

                  const contents = (
                    <>
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.03] font-display text-sm text-gold-200">
                        {episode.number}
                      </span>

                      {episode.thumbnailUrl ? (
                        <span className="relative block h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-white/10">
                          <PosterImage
                            src={episode.thumbnailUrl}
                            alt={`${anime.title} episode ${episode.number} thumbnail`}
                            sizes="80px"
                          />
                        </span>
                      ) : null}

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink">
                          {episode.title}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.68rem] text-ink-subtle">
                          {episode.airDate ? (
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays className="h-3 w-3" aria-hidden="true" />
                              {formatUtcDate(episode.airDate)}
                            </span>
                          ) : null}
                          {duration ? <span>{duration}</span> : null}
                          {qualities.map((quality) => (
                            <span
                              key={quality}
                              className="rounded border border-white/10 bg-white/[0.03] px-1.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.1em]"
                            >
                              {quality}
                            </span>
                          ))}
                        </p>
                      </div>
                    </>
                  );

                  return (
                    <li
                      key={episode.id}
                      id={`episode-${episode.number}`}
                      className="scroll-mt-28"
                    >
                      {upcoming ? (
                        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                          {contents}
                          <span className="w-fit rounded-full border border-sky-500/25 bg-sky-500/10 px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-sky-300">
                            Upcoming
                          </span>
                        </div>
                      ) : (
                        <Link
                          href={`/watch/${anime.slug}?ep=${episode.number}`}
                          className="group flex flex-col gap-3 p-4 transition duration-300 hover:bg-white/[0.03] sm:flex-row sm:items-center"
                        >
                          {contents}
                          <span className="btn btn-outline btn-sm w-fit shrink-0">
                            <Play className="h-3.5 w-3.5" aria-hidden="true" />
                            Watch
                          </span>
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ol>
            ) : (
              <EmptyState
                icon={Clapperboard}
                title="No published episodes yet"
                description="Episodes appear here once they are published. Check the release schedule for upcoming air dates."
                action={{ href: "/schedule", label: "Release schedule" }}
                className="mt-5"
              />
            )}

            {scheduledNext ? (
              <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-white/5 bg-surface/60 p-4 sm:flex-row sm:items-center">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.03] font-display text-sm text-gold-200">
                  {scheduledNext.nextEpisodeNumber}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">
                    Episode {scheduledNext.nextEpisodeNumber}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.68rem] text-ink-subtle">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3 w-3" aria-hidden="true" />
                      {WEEKDAY_LABELS[scheduledNext.dayOfWeek] ??
                        scheduledNext.dayOfWeek}{" "}
                      · {scheduledNext.releaseTime}{" "}
                      <span className="text-ink-subtle/70">
                        {scheduledNext.timezone}
                      </span>
                    </span>
                  </p>
                </div>
                <span className="w-fit rounded-full border border-sky-500/25 bg-sky-500/10 px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-sky-300">
                  Scheduled
                </span>
              </div>
            ) : null}
          </section>

          <ReviewsSection
            animeId={anime.id}
            slug={anime.slug}
            average={reviews.average}
            count={reviews.count}
            reviews={reviews.approved}
            viewerReview={reviews.viewer}
            isAuthenticated={Boolean(user)}
          />

          {anime.relations.length ? (
            <section>
              <h2 className="font-display text-xl font-semibold text-ink sm:text-2xl">
                Related anime
              </h2>
              <div className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
                {anime.relations.map(({ type, anime: related }) => (
                  <div key={`${type}-${related.id}`}>
                    <p className="mb-2 text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-gold-400/90">
                      {ANIME_RELATION_LABELS[type] ?? type}
                    </p>
                    <AnimeCard anime={related} />
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <aside>
          <div className="surface p-6">
            <h2 className="font-display text-lg font-semibold text-ink">
              Information
            </h2>
            <dl className="mt-3">
              <InfoRow label="Type" value={ANIME_TYPE_LABELS[anime.type]} />
              <InfoRow
                label="Status"
                value={ANIME_STATUS_LABELS[anime.status] ?? anime.status}
              />
              <InfoRow label="Episodes" value={episodeCount} />
              <InfoRow label="Release year" value={anime.releaseYear} />
              <InfoRow label="Season" value={seasonLabel} />
              <InfoRow label="Studio" value={anime.studio} />
              <InfoRow
                label="Rating"
                value={
                  rating ? (
                    <span className="inline-flex items-center gap-1 text-gold-200">
                      <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      {rating}
                    </span>
                  ) : null
                }
              />
            </dl>

            {genres.length ? (
              <div className="mt-5 border-t border-white/5 pt-4">
                <p className="text-[0.66rem] font-semibold uppercase tracking-[0.18em] text-ink-subtle">
                  Genres
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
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
              </div>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function AnimePage({ params }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AnimeDetail params={params} />
    </Suspense>
  );
}
