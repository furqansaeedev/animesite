import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Clapperboard,
  Database,
  Eye,
  Users,
  MessageSquare,
  Video,
} from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getDashboardData } from "@/lib/admin/dashboard";
import { formatRelativeDate } from "@/lib/format";
import AdminPageHeader from "./_components/AdminPageHeader";
import StatCard from "./_components/StatCard";
import StatusPill from "./_components/StatusPill";
import EmptyPanel from "./_components/EmptyPanel";

export const metadata = {
  title: "Dashboard",
};

function describeAction(action) {
  if (!action) return "activity";
  return action.replaceAll(".", " ").replaceAll("-", " ").replaceAll("_", " ");
}


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function AdminDashboardPage() {
  const admin = await requireAdminPage();
  const data = await getDashboardData();
  const canViewAnalytics = admin.access.has("analytics.view");

  const systemRows = [
    {
      label: "Database",
      detail: "Neon PostgreSQL",
      state: data.system.database ? "Connected" : "Unavailable",
      tone: data.system.database ? "green" : "red",
    },
    {
      label: "Image storage",
      detail: "Local /images & B2 public URLs",
      state: `${data.system.imageLinks} linked images`,
      tone: data.system.imageLinks > 0 ? "green" : "muted",
    },
    {
      label: "Video platform",
      detail: "Backblaze B2 signed MP4 / HLS",
      state:
        data.system.videoSources > 0
          ? `${data.system.videoSources} sources`
          : "No sources yet",
      tone: data.system.videoSources > 0 ? "green" : "muted",
    },
    {
      label: "Email service",
      detail: "Brevo SMTP",
      state: data.system.email ? "Configured" : "Not configured",
      tone: data.system.email ? "green" : "red",
    },
    {
      label: "Maintenance mode",
      detail: "Public site availability",
      state: data.system.maintenanceMode ? "Enabled" : "Off",
      tone: data.system.maintenanceMode ? "gold" : "muted",
    },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl">
      <AdminPageHeader
        eyebrow="Admin overview"
        title="Dashboard"
        description="Live catalog, audience and infrastructure health for AIME."
        actions={
          canViewAnalytics ? (
            <Link href="/admin/analytics" className="btn btn-outline btn-sm">
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              Open analytics
            </Link>
          ) : null
        }
      />

      <section className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total anime"
          value={data.counts.anime}
          detail={`${data.counts.publishedAnime} published`}
          icon={Clapperboard}
        />
        <StatCard
          label="Total episodes"
          value={data.counts.episodes}
          detail={`${data.counts.publishedEpisodes} published`}
          icon={Video}
        />
        <StatCard
          label="Registered users"
          value={data.counts.users}
          detail={`${data.counts.newUsers30} new in 30 days`}
          icon={Users}
        />
        <StatCard
          label="Reviews"
          value={data.counts.reviews}
          detail={`${data.counts.pendingReviews} pending moderation`}
          icon={MessageSquare}
        />
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="surface p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl border border-gold-500/30 bg-gold-500/10 text-gold-300">
                <Eye className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-ink">
                  Audience · last 30 days
                </h2>
                <p className="text-xs text-ink-subtle">
                  Unique visitors and page views from tracked traffic
                </p>
              </div>
            </div>
            {canViewAnalytics ? (
              <Link
                href="/admin/analytics"
                className="inline-flex items-center gap-1 text-xs font-semibold text-gold-300 transition hover:text-gold-200"
              >
                Details
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : null}
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-ink-subtle">
                Visitors
              </p>
              <p className="mt-2 text-2xl font-semibold text-ink">
                {data.analytics.uniqueVisitors}
              </p>
            </div>
            <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-ink-subtle">
                Page views
              </p>
              <p className="mt-2 text-2xl font-semibold text-ink">
                {data.analytics.pageViews}
              </p>
            </div>
            <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-ink-subtle">
                New users
              </p>
              <p className="mt-2 text-2xl font-semibold text-ink">
                {data.counts.newUsers30}
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <h3 className="text-[0.62rem] font-semibold uppercase tracking-[0.24em] text-ink-subtle">
                Popular anime
              </h3>
              {data.popular.length ? (
                <ol className="mt-3 space-y-2.5">
                  {data.popular.map((item, index) => (
                    <li
                      key={item.id}
                      className="flex items-center gap-3 text-sm"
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
                </ol>
              ) : (
                <p className="mt-3 text-xs text-ink-subtle">
                  No watchlist activity recorded yet.
                </p>
              )}
            </div>
            <div>
              <h3 className="text-[0.62rem] font-semibold uppercase tracking-[0.24em] text-ink-subtle">
                Most watched episodes
              </h3>
              {data.mostWatched.length ? (
                <ol className="mt-3 space-y-2.5">
                  {data.mostWatched.map((item, index) => (
                    <li
                      key={item.id}
                      className="flex items-center gap-3 text-sm"
                    >
                      <span className="w-4 text-xs font-semibold text-gold-400/80">
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-ink">
                        {item.anime?.title} · E{item.number}
                      </span>
                      <span className="text-xs text-ink-subtle">
                        {item.count} views
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-3 text-xs text-ink-subtle">
                  No watch activity recorded yet.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="surface p-6">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-gold-500/30 bg-gold-500/10 text-gold-300">
              <Activity className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-ink">Recent activity</h2>
              <p className="text-xs text-ink-subtle">
                Latest administrator actions
              </p>
            </div>
          </div>
          {data.activity.length ? (
            <ul className="mt-5 divide-y divide-white/5">
              {data.activity.map((entry) => (
                <li key={entry.id} className="py-3">
                  <p className="text-sm leading-snug text-ink-muted">
                    <span className="font-medium text-gold-200">
                      {entry.adminName}
                    </span>{" "}
                    {describeAction(entry.action)}
                  </p>
                  <p className="mt-1 text-[0.68rem] text-ink-subtle">
                    {formatRelativeDate(entry.createdAt)}
                    {entry.entityType ? ` · ${entry.entityType}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-5">
              <EmptyPanel
                icon={Activity}
                title="No activity yet"
                description="Management actions will be logged here automatically."
              />
            </div>
          )}
        </div>
      </section>

      <section className="surface mt-6 p-6">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl border border-gold-500/30 bg-gold-500/10 text-gold-300">
            <Database className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-ink">System status</h2>
            <p className="text-xs text-ink-subtle">
              Live service connectivity and configuration checks
            </p>
          </div>
        </div>
        <ul className="mt-4 divide-y divide-white/5">
          {systemRows.map((row) => (
            <li
              key={row.label}
              className="flex flex-wrap items-center gap-3 py-3.5"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm text-ink">{row.label}</span>
                <span className="block text-xs text-ink-subtle">
                  {row.detail}
                </span>
              </span>
              <StatusPill label={row.state} tone={row.tone} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
