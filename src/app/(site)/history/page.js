import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { isToday, isYesterday } from "date-fns";
import { History, PlayCircle } from "lucide-react";
import EmptyState from "../_components/catalog/EmptyState";
import Pagination from "../_components/catalog/Pagination";
import PosterImage from "../_components/catalog/PosterImage";
import { PageSkeleton } from "../_components/catalog/Skeletons";
import { requireUser } from "@/lib/getCurrentUser";
import { getHistoryPage } from "@/lib/library";
import { getPrisma } from "@/lib/prisma";
import { formatDate, formatDuration } from "@/lib/format";
import { toURLSearchParams } from "@/lib/search-params";

export const metadata = {
  title: "Watch History",
  description: "Episodes you watched on AIME.",
  robots: { index: false, follow: false },
};

function dayLabel(value) {
  if (isToday(value)) return "Today";
  if (isYesterday(value)) return "Yesterday";
  return formatDate(value, "EEEE, MMM d");
}

function groupByDay(items) {
  const groups = [];

  for (const item of items) {
    const label = dayLabel(item.watchedAt);
    const last = groups[groups.length - 1];
    if (last && last.label === label) {
      last.items.push(item);
    } else {
      groups.push({ label, items: [item] });
    }
  }

  return groups;
}

function getPercent(progress) {
  if (!progress || !progress.durationSeconds) return null;
  if (progress.completed) return 100;
  return Math.min(
    100,
    Math.max(1, Math.round((progress.positionSeconds / progress.durationSeconds) * 100)),
  );
}

async function HistoryContent({ searchParams }) {
  await connection();
  const user = await requireUser("/history");
  const params = toURLSearchParams(await searchParams);
  const { items, pagination } = await getHistoryPage(
    getPrisma(),
    user.id,
    params,
  );
  const groups = groupByDay(items);

  return (
    <div className="shell py-12 lg:py-16">
      <header className="max-w-3xl animate-fade-up">
        <p className="eyebrow">
          <History className="h-3.5 w-3.5" aria-hidden="true" />
          Your library
        </p>
        <h1 className="page-title mt-4">Watch history</h1>
        <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
          Every episode you played, newest first. Resume where you stopped or
          rewatch a favourite.
        </p>
      </header>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-ink-subtle">
          {pagination.total === 1
            ? "1 episode watched"
            : `${pagination.total} episodes watched`}
        </p>
        {pagination.totalPages > 1 ? (
          <p className="text-xs text-ink-subtle">
            Page {pagination.page} of {pagination.totalPages}
          </p>
        ) : null}
      </div>

      {items.length ? (
        <div className="mt-6 space-y-8">
          {groups.map((group) => (
            <section key={group.label}>
              <h2 className="text-[0.66rem] font-semibold uppercase tracking-[0.24em] text-gold-400/90">
                {group.label}
              </h2>
              <ul className="mt-3 divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/5 bg-surface/60">
                {group.items.map((entry) => {
                  const { episode } = entry;
                  const { anime } = episode;
                  const percent = getPercent(entry.progress);
                  const image =
                    episode.thumbnailUrl ??
                    anime.bannerUrl ??
                    anime.thumbnailUrl ??
                    anime.posterUrl;
                  const href = `/watch/${anime.slug}?ep=${episode.number}`;

                  return (
                    <li key={entry.id}>
                      <Link
                        href={href}
                        className="group flex items-center gap-4 p-4 transition hover:bg-white/[0.03]"
                      >
                        <span className="relative block h-16 w-28 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-midnight-900">
                          <PosterImage
                            src={image}
                            alt={`${anime.title} episode ${episode.number}`}
                            sizes="112px"
                            className="transition duration-500 group-hover:scale-105"
                          />
                          <span className="absolute inset-0 grid place-items-center bg-night-950/30">
                            <PlayCircle
                              className="h-6 w-6 text-ink/80 transition group-hover:text-gold-200"
                              aria-hidden="true"
                            />
                          </span>
                          {percent ? (
                            <span className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
                              <span
                                className="block h-full bg-gradient-to-r from-gold-400 to-gold-600"
                                style={{ width: `${percent}%` }}
                              />
                            </span>
                          ) : null}
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink transition group-hover:text-gold-200">
                            {anime.title}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-ink-muted">
                            Episode {episode.number} · {episode.title}
                          </span>
                          <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.66rem] text-ink-subtle">
                            {formatDuration(episode.durationSeconds) ? (
                              <span>{formatDuration(episode.durationSeconds)}</span>
                            ) : null}
                            <span>
                              {entry.progress?.completed
                                ? "Completed"
                                : percent
                                  ? `${percent}% watched`
                                  : "Not started"}
                            </span>
                          </span>
                        </span>

                        <span className="hidden shrink-0 items-center gap-1 text-xs font-semibold uppercase tracking-[0.16em] text-gold-300 sm:inline-flex">
                          {entry.progress?.completed
                            ? "Rewatch"
                            : percent
                              ? "Resume"
                              : "Play"}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={History}
          title="Nothing watched yet"
          description="Episodes you play while signed in appear here with your progress. Nothing is recorded until you actually watch."
          action={{ href: "/series", label: "Find something to watch" }}
          className="mt-6"
        />
      )}

      <Pagination
        pagination={pagination}
        basePath="/history"
        searchParams={params}
      />
    </div>
  );
}

export default function HistoryPage({ searchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <HistoryContent searchParams={searchParams} />
    </Suspense>
  );
}
