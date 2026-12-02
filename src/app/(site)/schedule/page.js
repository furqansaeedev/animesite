import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { CalendarDays, Clock } from "lucide-react";
import EmptyState from "../_components/catalog/EmptyState";
import PosterImage from "../_components/catalog/PosterImage";
import { PageSkeleton } from "../_components/catalog/Skeletons";
import { getReleaseSchedule, getUpcomingEpisodes } from "@/lib/catalog";
import { getPrisma } from "@/lib/prisma";
import {
  WEEKDAYS,
  WEEKDAY_LABELS,
  getWeekdayFromDate,
} from "@/lib/anime-meta";
import { formatTime, formatWeekdayDate } from "@/lib/format";

export const metadata = {
  title: "Release Schedule",
  description:
    "The AIME weekly anime release schedule — release days, times and upcoming episodes drawn from the catalog database.",
};

async function ScheduleContent() {
  await connection();
  const prisma = getPrisma();
  const [schedules, upcoming] = await Promise.all([
    getReleaseSchedule(prisma),
    getUpcomingEpisodes(prisma, 20),
  ]);

  const today = getWeekdayFromDate();
  const grouped = new Map(WEEKDAYS.map((day) => [day, []]));
  for (const entry of schedules) {
    grouped.get(entry.dayOfWeek)?.push(entry);
  }

  return (
    <div className="mt-10 space-y-14">
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-ink sm:text-2xl">
            Weekly schedule
          </h2>
          <p className="text-xs text-ink-subtle">
            Times are shown in each title&apos;s configured timezone.
          </p>
        </div>

        {schedules.length ? (
          <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {WEEKDAYS.map((day) => {
              const entries = grouped.get(day) ?? [];
              const isToday = day === today;

              return (
                <div
                  key={day}
                  className={`surface p-4 ${
                    isToday
                      ? "border-gold-500/40 bg-surface-raised/70"
                      : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-ink">
                      {WEEKDAY_LABELS[day]}
                    </h3>
                    {isToday ? (
                      <span className="rounded-full border border-gold-500/30 bg-gold-500/10 px-2 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.16em] text-gold-200">
                        Today
                      </span>
                    ) : null}
                  </div>

                  <ul className="mt-3 space-y-3">
                    {entries.length ? (
                      entries.map((entry) => (
                        <li key={entry.id}>
                          <Link
                            href={`/anime/${entry.anime.slug}`}
                            className="group flex items-center gap-3"
                          >
                            <span className="relative block h-14 w-10 shrink-0 overflow-hidden rounded-md border border-white/10">
                              <PosterImage
                                src={
                                  entry.anime.thumbnailUrl ??
                                  entry.anime.posterUrl
                                }
                                alt={`${entry.anime.title} poster`}
                                sizes="40px"
                              />
                            </span>
                            <span className="min-w-0">
                              <span className="line-clamp-1 block text-xs font-semibold text-ink transition group-hover:text-gold-200">
                                {entry.anime.title}
                              </span>
                              <span className="mt-0.5 block text-[0.64rem] text-ink-subtle">
                                {entry.nextEpisodeNumber
                                  ? `Episode ${entry.nextEpisodeNumber}`
                                  : "New episode"}{" "}
                                · {entry.releaseTime}{" "}
                                <span className="text-ink-subtle/70">
                                  {entry.timezone}
                                </span>
                              </span>
                            </span>
                          </Link>
                        </li>
                      ))
                    ) : (
                      <li className="text-[0.68rem] text-ink-subtle/70">
                        No releases scheduled
                      </li>
                    )}
                  </ul>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={CalendarDays}
            title="No weekly releases yet"
            description="Active release schedules appear here once titles and their release days are set in the catalog."
            className="mt-5"
          />
        )}
      </section>

      <section>
        <h2 className="font-display text-xl font-semibold text-ink sm:text-2xl">
          Upcoming episodes
        </h2>

        {upcoming.length ? (
          <ol className="mt-5 divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/5 bg-surface/60">
            {upcoming.map((episode) => (
              <li
                key={episode.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5"
              >
                <div className="flex w-full items-center gap-3 sm:w-52">
                  <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-gold-200">
                    <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-ink">
                      {formatWeekdayDate(episode.airDate)}
                    </p>
                    <p className="mt-0.5 text-[0.66rem] text-ink-subtle">
                      {formatTime(episode.airDate)}
                    </p>
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <Link
                    href={`/anime/${episode.anime.slug}`}
                    className="text-sm font-semibold text-ink transition hover:text-gold-200"
                  >
                    {episode.anime.title}
                  </Link>
                  <p className="mt-0.5 text-[0.68rem] text-ink-subtle">
                    Episode {episode.number} · {episode.title}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState
            icon={Clock}
            title="No upcoming episodes yet"
            description="Future episode air dates appear here as soon as they are added to published titles."
            className="mt-5"
          />
        )}
      </section>
    </div>
  );
}

export default function SchedulePage() {
  return (
    <div className="shell py-12 lg:py-16">
      <header className="max-w-3xl animate-fade-up">
        <p className="eyebrow">
          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
          Schedule
        </p>
        <h1 className="page-title mt-4">Release schedule</h1>
        <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
          The weekly cadence of the catalog and the next episodes on the way.
          Everything here comes straight from the release data stored for each
          title.
        </p>
      </header>

      <Suspense fallback={<PageSkeleton />}>
        <ScheduleContent />
      </Suspense>
    </div>
  );
}
