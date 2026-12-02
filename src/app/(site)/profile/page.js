import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  Bookmark,
  CheckCircle2,
  Clock,
  History,
  PlayCircle,
  Sparkles,
  UserRound,
} from "lucide-react";
import PosterImage from "../_components/catalog/PosterImage";
import { PageSkeleton } from "../_components/catalog/Skeletons";
import ProfileImageForm from "./_components/ProfileImageForm";
import { requireUser } from "@/lib/getCurrentUser";
import { getProfileOverview } from "@/lib/library";
import { getPrisma } from "@/lib/prisma";
import { formatDate, formatDuration, formatRelativeDate } from "@/lib/format";

export const metadata = {
  title: "My Profile",
  description: "Your AIME account and library at a glance.",
  robots: { index: false, follow: false },
};

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="surface p-5">
      <span className="grid h-9 w-9 place-items-center rounded-full border border-gold-500/25 bg-gold-500/10 text-gold-300">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <p className="mt-4 text-2xl font-semibold text-ink">{value}</p>
      <p className="mt-1 text-[0.66rem] font-semibold uppercase tracking-[0.18em] text-ink-subtle">
        {label}
      </p>
      {hint ? <p className="mt-1 text-xs text-ink-muted">{hint}</p> : null}
    </div>
  );
}

async function ProfileContent() {
  await connection();
  const user = await requireUser("/profile");
  const { account, stats, recent } = await getProfileOverview(
    getPrisma(),
    user.id,
  );

  if (!account) {
    return null;
  }

  const initial = (account.username || account.name || "A")
    .charAt(0)
    .toUpperCase();
  const watchTime = formatDuration(stats.watchSeconds);
  const roleLabel = account.role === "ADMIN" ? "Administrator" : "Member";

  return (
    <div className="shell py-12 lg:py-16">
      <header className="surface flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <ProfileImageForm
            image={account.image}
            initial={initial}
            username={account.username || account.name}
          />
          <div className="min-w-0">
            <p className="text-[0.62rem] font-semibold uppercase tracking-[0.28em] text-gold-400/80">
              {roleLabel}
            </p>
            <h1 className="mt-1 truncate text-2xl font-semibold text-ink">
              {account.username}
            </h1>
            <p className="truncate text-sm text-ink-muted">{account.email}</p>
            <p className="mt-1 text-xs text-ink-subtle">
              Member since {formatDate(account.createdAt)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/watchlist" className="btn btn-outline btn-sm">
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            Watchlist
          </Link>
          <Link href="/history" className="btn btn-gold btn-sm">
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            History
          </Link>
        </div>
      </header>

      <section
        aria-label="Library statistics"
        className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        <StatCard
          icon={Bookmark}
          label="Watchlist"
          value={stats.watchlist}
          hint={stats.watchlist === 1 ? "Saved title" : "Saved titles"}
        />
        <StatCard
          icon={PlayCircle}
          label="Episodes watched"
          value={stats.watched}
          hint={
            stats.inProgress
              ? `${stats.inProgress} in progress`
              : "No episode in progress"
          }
        />
        <StatCard
          icon={CheckCircle2}
          label="Completed"
          value={stats.completed}
          hint="Episodes finished"
        />
        <StatCard
          icon={Clock}
          label="Time watched"
          value={watchTime ?? "—"}
          hint="Tracked playback time"
        />
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="surface p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-ink">
              Recent activity
            </h2>
            <Link
              href="/history"
              className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-300 transition hover:text-gold-200"
            >
              View all
            </Link>
          </div>

          {recent.length ? (
            <ul className="mt-4 divide-y divide-white/5">
              {recent.map((entry) => {
                const { episode } = entry;
                const { anime } = episode;
                const image =
                  episode.thumbnailUrl ??
                  anime.bannerUrl ??
                  anime.thumbnailUrl ??
                  anime.posterUrl;

                return (
                  <li key={entry.id}>
                    <Link
                      href={`/watch/${anime.slug}?ep=${episode.number}`}
                      className="group flex items-center gap-3 py-3"
                    >
                      <span className="relative block h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-midnight-900">
                        <PosterImage
                          src={image}
                          alt={`${anime.title} episode ${episode.number}`}
                          sizes="80px"
                          className="transition duration-500 group-hover:scale-105"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink transition group-hover:text-gold-200">
                          {anime.title}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-ink-subtle">
                          Episode {episode.number} · {episode.title}
                        </span>
                      </span>
                      <span className="hidden shrink-0 text-[0.66rem] text-ink-subtle sm:block">
                        {formatRelativeDate(entry.watchedAt)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-6 rounded-xl border border-white/5 bg-white/[0.02] px-5 py-8 text-center">
              <Sparkles
                className="mx-auto h-5 w-5 text-gold-300"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-medium text-ink">
                No activity yet
              </p>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-ink-subtle">
                Start an episode and it will appear here with your progress.
              </p>
              <Link href="/" className="btn btn-outline btn-sm mt-4">
                Browse anime
              </Link>
            </div>
          )}
        </section>

        <aside className="surface h-fit p-6">
          <h2 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-ink">
            <UserRound className="h-4 w-4 text-gold-300" aria-hidden="true" />
            Account
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-subtle">Username</dt>
              <dd className="truncate text-ink">{account.username}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-subtle">Email</dt>
              <dd className="truncate text-ink">{account.email}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-subtle">Role</dt>
              <dd className="text-ink">{roleLabel}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-subtle">In progress</dt>
              <dd className="text-ink">{stats.inProgress}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-subtle">Member since</dt>
              <dd className="text-ink">{formatDate(account.createdAt)}</dd>
            </div>
          </dl>
          <div className="mt-5 border-t border-white/5 pt-4">
            <Link href="/schedule" className="btn btn-outline btn-sm w-full">
              Release schedule
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProfileContent />
    </Suspense>
  );
}
