import { Suspense } from "react";
import Link from "next/link";
import { Download, FileVideo } from "lucide-react";
import EmptyState from "../_components/catalog/EmptyState";
import PosterImage from "../_components/catalog/PosterImage";
import { PageSkeleton } from "../_components/catalog/Skeletons";
import { MEDIA_QUALITY_LABELS } from "@/lib/anime-meta";
import { getPrisma } from "@/lib/prisma";
import { formatDuration } from "@/lib/format";

export const metadata = {
  title: "Downloads",
  description: "Downloadable episodes from the AIME catalog.",
};

async function DownloadContent() {
  const catalog = await getPrisma().anime.findMany({
    where: {
      isPublished: true,
      episodes: {
        some: {
          isPublished: true,
          mediaAssets: { some: { isDownloadable: true, isPublished: true } },
        },
      },
    },
    orderBy: { title: "asc" },
    select: {
      id: true,
      slug: true,
      title: true,
      posterUrl: true,
      episodes: {
        where: {
          isPublished: true,
          mediaAssets: { some: { isDownloadable: true, isPublished: true } },
        },
        orderBy: { number: "asc" },
        select: {
          id: true,
          number: true,
          title: true,
          durationSeconds: true,
          mediaAssets: {
            where: { isDownloadable: true, isPublished: true },
            orderBy: { quality: "desc" },
            select: { id: true, kind: true, quality: true, label: true },
          },
        },
      },
    },
  });

  const episodeTotal = catalog.reduce(
    (total, anime) => total + anime.episodes.length,
    0,
  );

  return (
    <div className="shell py-12 lg:py-16">
      <p className="eyebrow">
        <span aria-hidden="true" className="h-px w-10 bg-gold-500/60" />
        Library
      </p>
      <h1 className="page-title mt-4">Downloads</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">
        Episodes with downloadable files, provided by the catalog team. Each
        download is delivered securely from AIME storage.
      </p>

      {catalog.length ? (
        <>
          <p className="mt-6 text-xs uppercase tracking-[0.2em] text-ink-subtle">
            {episodeTotal} downloadable {episodeTotal === 1 ? "episode" : "episodes"} ·{" "}
            {catalog.length} {catalog.length === 1 ? "series" : "series"}
          </p>

          <div className="mt-8 space-y-6">
            {catalog.map((anime) => (
              <article key={anime.id} className="surface overflow-hidden">
                <div className="flex items-center gap-4 border-b border-white/5 p-4 sm:p-5">
                  <span className="relative block h-20 w-14 shrink-0 overflow-hidden rounded-lg border border-white/10">
                    <PosterImage
                      src={anime.posterUrl}
                      alt={`${anime.title} poster`}
                      sizes="56px"
                    />
                  </span>
                  <div className="min-w-0">
                    <Link
                      href={`/anime/${anime.slug}`}
                      className="block truncate font-display text-lg font-semibold text-ink transition hover:text-gold-200"
                    >
                      {anime.title}
                    </Link>
                    <p className="mt-1 text-xs text-ink-subtle">
                      {anime.episodes.length}{" "}
                      {anime.episodes.length === 1 ? "episode" : "episodes"}
                    </p>
                  </div>
                </div>

                <ul className="divide-y divide-white/5">
                  {anime.episodes.map((episode) => {
                    const duration = formatDuration(episode.durationSeconds);

                    return (
                      <li
                        key={episode.id}
                        className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.03] font-display text-sm text-gold-200">
                            {episode.number}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink">
                              {episode.title}
                            </p>
                            {duration ? (
                              <p className="mt-1 text-[0.68rem] text-ink-subtle">
                                {duration}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {episode.mediaAssets.map((asset) => {
                            const quality =
                              MEDIA_QUALITY_LABELS[asset.quality] ?? null;
                            const label =
                              asset.label || quality || asset.kind;

                            return (
                              <a
                                key={asset.id}
                                href={`/api/media/download/${asset.id}`}
                                rel="noopener noreferrer"
                                className="btn btn-outline btn-sm"
                                aria-label={`Download ${anime.title} episode ${episode.number} ${label}`}
                              >
                                <Download
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Download {label}
                              </a>
                            );
                          })}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </article>
            ))}
          </div>
        </>
      ) : (
        <EmptyState
          icon={FileVideo}
          title="No downloads yet"
          description="Downloadable episodes appear here once the catalog team marks media files as downloadable. In the meantime, every published episode is available on its anime page."
          action={{ href: "/series", label: "Browse the catalog" }}
          className="mt-8"
        />
      )}
    </div>
  );
}

export default function DownloadPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DownloadContent />
    </Suspense>
  );
}
