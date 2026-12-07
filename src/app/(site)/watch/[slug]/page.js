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
} from "lucide-react";
import EmptyState from "../../_components/catalog/EmptyState";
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

  const { anime, episodes, episode, asset, hasEmbedOnly, prevEpisode, nextEpisode } =
    data;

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

      <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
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
        </div>

        <aside className="surface overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-white/5 px-4 py-3">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
              <ListVideo className="h-4 w-4 text-gold-300" aria-hidden="true" />
              Episodes
            </h2>
            <span className="text-xs text-ink-subtle">
              {episodes.length} available
            </span>
          </div>
          <ol className="max-h-[560px] overflow-y-auto">
            {episodes.map((item) => {
              const active = item.id === episode.id;
              const playable = item.mediaAssets.some(
                (entry) => entry.kind === "HLS" || entry.kind === "MP4",
              );

              return (
                <li key={item.id}>
                  <Link
                    href={hrefForEpisode(item.number)}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-start gap-3 border-b border-white/5 px-4 py-3 transition last:border-0 ${
                      active
                        ? "bg-gold-500/10 text-gold-100"
                        : "text-ink-muted hover:bg-white/[0.03] hover:text-ink"
                    }`}
                  >
                    <span
                      className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border text-xs font-semibold ${
                        active
                          ? "border-gold-500/40 bg-gold-500/15 text-gold-200"
                          : "border-white/10 bg-white/[0.03] text-ink-subtle"
                      }`}
                    >
                      {item.number}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {item.title}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.66rem] text-ink-subtle">
                        {formatDuration(item.durationSeconds) ?? "Duration TBA"}
                        {!playable ? (
                          <span className="text-gold-300/80">No source</span>
                        ) : null}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </aside>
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
