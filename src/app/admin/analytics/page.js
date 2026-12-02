import { Suspense } from "react";
import Link from "next/link";
import { BarChart3, Clock3, Eye, TrendingUp, Users } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import {
  ANALYTICS_RANGES,
  getAnalyticsData,
  readAnalyticsRange,
} from "@/lib/admin/analytics";
import { formatDate, formatDuration } from "@/lib/format";
import AdminPageHeader from "../_components/AdminPageHeader";
import StatCard from "../_components/StatCard";
import EmptyPanel from "../_components/EmptyPanel";

export const metadata = {
  title: "Analytics",
};

function RangeTabs({ active }) {
  return (
    <div className="inline-flex rounded-full border border-white/10 bg-night-900/60 p-1">
      {ANALYTICS_RANGES.map((days) => (
        <Link
          key={days}
          href={`/admin/analytics?range=${days}`}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            days === active
              ? "bg-gold-500 text-night-950"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          {days} days
        </Link>
      ))}
    </div>
  );
}

function ViewsChart({ series, peakViews }) {
  return (
    <div className="rail mt-6 items-end gap-1.5 pb-1">
      {series.map((entry) => {
        const height = Math.max(
          3,
          Math.round((entry.views / peakViews) * 100),
        );
        return (
          <div
            key={entry.date}
            className="flex w-full min-w-2.5 flex-col items-center justify-end gap-1.5"
            title={`${formatDate(entry.date)} · ${entry.views} views · ${entry.visitors} visitors · ${entry.registrations} sign-ups`}
          >
            <div className="flex h-36 w-full items-end">
              <div
                className="w-full rounded-t-sm bg-gradient-to-t from-gold-700/60 via-gold-500/80 to-gold-300"
                style={{ height: `${height}%` }}
              />
            </div>
            {series.length <= 30 ? (
              <span className="text-[0.55rem] text-ink-subtle">
                {formatDate(entry.date, "d")}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

async function AnalyticsContent({ searchParams }) {
  await requireAdminPage("analytics.view");
  const params = await searchParams;
  const days = readAnalyticsRange(params);
  const data = await getAnalyticsData(days);

  const averageViews = Math.round(data.totals.views / days);

  return (
    <div className="mx-auto w-full max-w-6xl">
      <AdminPageHeader
        eyebrow="Admin analytics"
        title="Analytics"
        description="Tracked traffic, registrations and watch engagement for the selected period."
        actions={<RangeTabs active={days} />}
      />

      <section className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Page views"
          value={data.totals.views}
          detail={`~${averageViews} per day`}
          icon={Eye}
        />
        <StatCard
          label="Unique visitors"
          value={data.totals.visitors}
          detail="Distinct browsers per day (summed)"
          icon={Users}
        />
        <StatCard
          label="New registrations"
          value={data.totals.registrations}
          detail={`Accounts created in ${days} days`}
          icon={TrendingUp}
        />
        <StatCard
          label="Watch time"
          value={formatDuration(data.totals.watchSeconds) ?? "0 min"}
          detail={
            data.engagement.rate === null
              ? "No playback activity yet"
              : `${data.engagement.rate}% episode completion`
          }
          icon={Clock3}
        />
      </section>

      <section className="surface mt-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-gold-500/30 bg-gold-500/10 text-gold-300">
              <BarChart3 className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-ink">
                Page views per day
              </h2>
              <p className="text-xs text-ink-subtle">
                Hover a bar for visitors and sign-ups
              </p>
            </div>
          </div>
          <p className="text-xs text-ink-subtle">
            {formatDate(data.start)} — {formatDate(new Date())}
          </p>
        </div>
        {data.totals.views > 0 ? (
          <ViewsChart series={data.series} peakViews={data.peakViews} />
        ) : (
          <div className="mt-6">
            <EmptyPanel
              icon={BarChart3}
              title="No tracked visits in this period"
              description="Traffic appears here once visitors browse the public site with tracking enabled."
            />
          </div>
        )}
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="surface p-6">
          <h2 className="text-sm font-semibold text-ink">Top pages</h2>
          <p className="mt-1 text-xs text-ink-subtle">
            Most viewed public paths in this period
          </p>
          {data.topPaths.length ? (
            <ul className="mt-4 divide-y divide-white/5">
              {data.topPaths.map((row) => (
                <li
                  key={row.path}
                  className="flex items-center gap-3 py-2.5 text-sm"
                >
                  <span className="min-w-0 flex-1 truncate font-mono text-xs text-ink-muted">
                    {row.path}
                  </span>
                  <span className="text-xs font-semibold text-gold-300">
                    {row.count}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-xs text-ink-subtle">
              No page views recorded yet.
            </p>
          )}
        </div>

        <div className="surface p-6">
          <h2 className="text-sm font-semibold text-ink">
            Popular anime (watchlist adds)
          </h2>
          <p className="mt-1 text-xs text-ink-subtle">
            Titles saved the most in this period
          </p>
          {data.popular.length ? (
            <ul className="mt-4 divide-y divide-white/5">
              {data.popular.map((item, index) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3 py-2.5 text-sm"
                >
                  <span className="w-4 text-xs font-semibold text-gold-400/80">
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-ink">
                    {item.title}
                  </span>
                  <span className="text-xs text-ink-subtle">
                    {item.count} saves
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-xs text-ink-subtle">
              No watchlist activity in this period.
            </p>
          )}
        </div>

        <div className="surface p-6">
          <h2 className="text-sm font-semibold text-ink">
            Most watched episodes
          </h2>
          <p className="mt-1 text-xs text-ink-subtle">
            Playback activity in this period
          </p>
          {data.mostWatched.length ? (
            <ul className="mt-4 divide-y divide-white/5">
              {data.mostWatched.map((item, index) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3 py-2.5 text-sm"
                >
                  <span className="w-4 text-xs font-semibold text-gold-400/80">
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-ink">
                    {item.anime?.title} · Episode {item.number}
                  </span>
                  <span className="text-xs text-ink-subtle">
                    {item.count} views
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-xs text-ink-subtle">
              No playback activity in this period.
            </p>
          )}
        </div>

        <div className="surface p-6">
          <h2 className="text-sm font-semibold text-ink">Engagement</h2>
          <p className="mt-1 text-xs text-ink-subtle">
            Playback sessions that reached completion
          </p>
          {data.engagement.total > 0 ? (
            <div className="mt-5">
              <div className="flex items-end justify-between gap-3">
                <p className="text-3xl font-semibold text-ink">
                  {data.engagement.rate}%
                </p>
                <p className="text-xs text-ink-subtle">
                  {data.engagement.completed} of {data.engagement.total} sessions
                </p>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-gold-600 to-gold-300"
                  style={{ width: `${data.engagement.rate}%` }}
                />
              </div>
              <p className="mt-4 text-xs leading-relaxed text-ink-subtle">
                Completion is measured from saved playback progress where the
                final position reached the end of the episode.
              </p>
            </div>
          ) : (
            <p className="mt-4 text-xs text-ink-subtle">
              No playback progress recorded yet.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function AnalyticsSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="skeleton h-8 w-48" />
      <div className="skeleton mt-4 h-4 w-96 max-w-full" />
      <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="skeleton h-32" />
        ))}
      </div>
      <div className="skeleton mt-6 h-64" />
    </div>
  );
}


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default function AdminAnalyticsPage({ searchParams }) {
  return (
    <Suspense fallback={<AnalyticsSkeleton />}>
      <AnalyticsContent searchParams={searchParams} />
    </Suspense>
  );
}
