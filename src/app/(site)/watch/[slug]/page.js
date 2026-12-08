import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  ListVideo,
  Sparkles,
} from "lucide-react";
import AnimeCard from "../../_components/catalog/AnimeCard";
import EmptyState from "../../_components/catalog/EmptyState";
import PosterImage from "../../_components/catalog/PosterImage";
import { PageSkeleton } from "../../_components/catalog/Skeletons";
import WatchPlayer from "./WatchPlayer";
import { getWatchPageData } from "@/lib/catalog";
import { buildPlaybackSource } from "@/lib/media";
import { getEpisodeProgress } from "@/lib/library";
import { getCurrentUser } from "@/lib/getCurrentUser";
import { getPrisma } from "@/lib/prisma";
import { formatDuration } from "@/lib/format";
import {
  buildPathWithParams,
  toURLSearchParams,
} from "@/lib/search-params";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const anime = await getPrisma().anime.findFirst({
    where: { slug, isPublished: true },
    select: { title: true },
  });

  if (!anime) {
    return {
      title: "Anime not found",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `Watch ${anime.title}`,
    robots: { index: false, follow: false },
  };
}

function RecommendedAnime({ items }) {
  if (!items.length) return null;

  return (
    <section className="mt-12 border-t border-white/5 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="inline-flex items-center gap-2 font-display text-xl font-semibold text-ink sm:text-2xl">
          <Sparkles className="h-4 w-4 text-gold-300" aria-hidden="true" />
          Recommended anime
        </h2>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
        {items.map((item) => (
          <AnimeCard key={item.id} anime={item} />
        ))}
      </div>
    </section>
  );
}

async function WatchContent({ params, searchParams }) {
  await connection();
  const { slug } = await params;
  const urlParams = toURLSearchParams(await searchParams);
  const requestedEpisode = Number.parseInt(urlParams.get("ep") ?? "", 10);

  const prisma = getPrisma();
  const data = await getWatchPageData(
    prisma,
    slug,
    Number.isFinite(requestedEpisode) ? requestedEpisode : null,
  );

  if (!data) notFound();

  const {
    anime,
    episodes,
    episode,
    asset,
    hasEmbedOnly,
    prevEpisode,
    nextEpisode,
    recommended,
  } = data;

  const user = await getCurrentUser();
  const progress =
    user && episode ? await getEpisodeProgress(prisma, user.id, episode.id) : null;
  const initialPosition =
    progress && !progress.completed ? progress.positionSeconds : 0;

  const playableSources = (
    await Promise.all(
      (episode?.mediaAssets ?? [])
        .filter((entry) => entry.kind === "MP4" || entry.kind === "HLS")
        .map((entry) => buildPlaybackSource(entry)),
    )
  ).filter(Boolean);
  const initialSource =
    playableSources.find((entry) => entry.assetId === asset?.id) ??
    playableSources[0] ??
    null;

  const hrefForEpisode = (number) =>
    buildPathWithParams(
      `/watch/${anime.slug}`,
      new URLSearchParams({ ep: String(number) }),
    );

  if (!episode) {
    return (
      <div className="shell py-12 lg:py-16">
        <Link
          href={`/anime/${anime.slug}`}
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-ink-subtle transition hover:text-gold-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {anime.title}
        </Link>
        <h1 className="page-title mt-4">Watch {anime.title}</h1>
        <EmptyState
          icon={Clapperboard}
          title="No episodes available yet"
          description="Episodes appear here once they are published with a playable source."
          action={{ href: `/anime/${anime.slug}`, label: "Back to details" }}
          className="mt-8"
        />
        <RecommendedAnime items={recommended} />
      </div>
    );
  }

  return (
    <div className="shell py-8 lg:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/anime/${anime.slug}`}
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-ink-subtle transition hover:text-gold-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {anime.title}
        </Link>
        <p className="text-xs uppercase tracking-[0.2em] text-ink-subtle">
          Episode {episode.number} of {episodes.length}
        </p>
      </div>

      <div className="mt-5">
        <div className="min-w-0">
          {initialSource ? (
            <WatchPlayer
              key={initialSource.assetId}
              animeSlug={anime.slug}
              animeTitle={anime.title}
              episodeId={episode.id}
              episodeNumber={episode.number}
              posterUrl={
                episode.thumbnailUrl ??
                anime.bannerUrl ??
                anime.thumbnailUrl ??
                anime.posterUrl
              }
              sources={playableSources}
              initialSourceId={initialSource.assetId}
              initialPosition={initialPosition}
              isAuthenticated={Boolean(user)}
            />
          ) : (
            <EmptyState
              icon={Clapperboard}
              title={
                hasEmbedOnly
                  ? "External embed not enabled"
                  : "No playable source yet"
              }
              description={
                hasEmbedOnly
                  ? "This episode is linked as an external embed. AIME only auto-plays direct MP4 or HLS sources, so a direct source needs to be attached."
                  : "This episode is published but has no playable MP4 or HLS source. It will play here once a source is attached."
              }
            />
          )}

          <div className="mt-7">
            <h1 className="text-2xl font-semibold leading-tight text-ink sm:text-3xl">
              {episode.title}
            </h1>
            <p className="mt-2 text-xs uppercase tracking-[0.2em] text-ink-subtle">
              Episode {episode.number}
              {formatDuration(episode.durationSeconds)
                ? ` · ${formatDuration(episode.durationSeconds)}`
                : ""}
              {asset ? ` · ${asset.kind}` : ""}
            </p>
            {episode.synopsis ? (
              <p className="mt-4 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-ink-muted">
                {episode.synopsis}
              </p>
            ) : null}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-6">
            {prevEpisode ? (
              <Link
                href={hrefForEpisode(prevEpisode.number)}
                className="btn btn-outline btn-sm"
                rel="prev"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Episode {prevEpisode.number}
              </Link>
            ) : (
              <span className="hidden sm:block" />
            )}
            {nextEpisode ? (
              <Link
                href={hrefForEpisode(nextEpisode.number)}
                className="btn btn-gold btn-sm"
                rel="next"
              >
                Next episode
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : null}
          </div>

          <section className="mt-10">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="inline-flex items-center gap-2 font-display text-xl font-semibold text-ink sm:text-2xl">
                <ListVideo className="h-4 w-4 text-gold-300" aria-hidden="true" />
                Episodes
              </h2>
              <p className="text-xs uppercase tracking-[0.2em] text-ink-subtle">
                {episodes.length} available
              </p>
            </div>

            <ol className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {episodes.map((item) => {
                const active = item.id === episode.id;
                const playable = item.mediaAssets.some(
                  (entry) => entry.kind === "HLS" || entry.kind === "MP4",
                );
                const duration = formatDuration(item.durationSeconds);
                const image =
                  item.thumbnailUrl ??
                  anime.bannerUrl ??
                  anime.thumbnailUrl ??
                  anime.posterUrl;

                return (
                  <li key={item.id}>
                    <Link
                      href={hrefForEpisode(item.number)}
                      aria-current={active ? "page" : undefined}
                      className={`group block overflow-hidden rounded-xl border transition duration-300 ${
                        active
                          ? "border-gold-500/60 bg-gold-500/10"
                          : "border-white/5 bg-surface/60 hover:border-gold-500/35"
                      }`}
                    >
                      <div className="relative aspect-video overflow-hidden bg-midnight-900">
                        <PosterImage
                          src={image}
                          alt={`${anime.title} episode ${item.number}`}
                          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 240px"
                          className="transition duration-500 group-hover:scale-105"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-night-950/75 via-night-950/5 to-transparent"
                        />
                        <span
                          className={`absolute left-2 top-2 rounded-md border px-1.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.12em] backdrop-blur ${
                            active
                              ? "border-gold-500/50 bg-gold-500/20 text-gold-100"
                              : "border-white/10 bg-night-950/75 text-ink-muted"
                          }`}
                        >
                          1x{item.number}
                        </span>
                        {duration ? (
                          <span className="absolute bottom-2 right-2 rounded bg-night-950/80 px-1.5 py-0.5 text-[0.6rem] font-medium text-ink-muted">
                            {duration}
                          </span>
                        ) : null}
                        {!playable ? (
                          <span className="absolute bottom-2 left-2 rounded bg-night-950/80 px-1.5 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-gold-300/90">
                            No source
                          </span>
                        ) : null}
                      </div>
                      <div className="px-3 py-2.5">
                        <p
                          className={`line-clamp-1 text-sm font-medium ${
                            active ? "text-gold-100" : "text-ink"
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[0.62rem] uppercase tracking-[0.16em] text-ink-subtle">
                          Episode {item.number}
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>

          <RecommendedAnime items={recommended} />
        </div>
      </div>
    </div>
  );
}

export default function WatchPage({ params, searchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <WatchContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
