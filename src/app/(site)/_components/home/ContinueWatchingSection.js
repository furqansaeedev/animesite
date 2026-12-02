import Link from "next/link";
import { connection } from "next/server";
import { PlayCircle } from "lucide-react";
import PosterImage from "../catalog/PosterImage";
import SectionHeader from "../catalog/SectionHeader";
import { getContinueWatching } from "@/lib/catalog";
import { getCurrentUser } from "@/lib/getCurrentUser";
import { getPrisma } from "@/lib/prisma";
import { formatEpisodeCount } from "@/lib/format";

function getProgressPercent(entry) {
  const duration = entry.durationSeconds ?? entry.episode.durationSeconds;
  if (!duration || duration <= 0) return null;
  return Math.min(100, Math.max(1, Math.round((entry.positionSeconds / duration) * 100)));
}

export default async function ContinueWatchingSection() {
  // Auth.js generates CSRF randomness; keep it behind the request boundary.
  await connection();
  const user = await getCurrentUser();
  if (!user) return null;

  const entries = await getContinueWatching(getPrisma(), user.id);
  if (!entries.length) return null;

  return (
    <section className="shell py-10">
      <SectionHeader
        eyebrow="Pick up where you left off"
        title="Continue watching"
        href="/history"
        linkLabel="Watch history"
      />
      <div className="rail mt-6">
        {entries.map((entry) => {
          const percent = getProgressPercent(entry);
          const { anime } = entry.episode;
          const image =
            entry.episode.thumbnailUrl ??
            anime.bannerUrl ??
            anime.thumbnailUrl ??
            anime.posterUrl;

          return (
            <Link
              key={entry.id}
              href={`/watch/${anime.slug}?ep=${entry.episode.number}`}
              className="group w-64 shrink-0 snap-start"
            >
              <div className="relative aspect-video overflow-hidden rounded-xl border border-white/5 bg-midnight-900">
                <PosterImage
                  src={image}
                  alt={`${anime.title} episode ${entry.episode.number}`}
                  sizes="(max-width: 640px) 80vw, 256px"
                  className="transition duration-700 ease-cinematic group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-night-950/35 transition group-hover:bg-night-950/20"
                />
                <span className="absolute inset-0 grid place-items-center">
                  <PlayCircle
                    className="h-10 w-10 text-ink/85 transition duration-300 group-hover:scale-110 group-hover:text-gold-200"
                    aria-hidden="true"
                  />
                </span>
                <span className="absolute left-2.5 top-2.5 rounded-full bg-night-950/80 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-gold-200 backdrop-blur">
                  EP {entry.episode.number}
                </span>
                {percent ? (
                  <span className="absolute inset-x-0 bottom-0 h-1 bg-white/10">
                    <span
                      className="block h-full bg-gradient-to-r from-gold-400 to-gold-600"
                      style={{ width: `${percent}%` }}
                    />
                  </span>
                ) : null}
              </div>
              <h3 className="mt-2.5 line-clamp-1 text-sm font-semibold text-ink transition group-hover:text-gold-200">
                {anime.title}
              </h3>
              <p className="mt-1 line-clamp-1 text-xs text-ink-subtle">
                {entry.episode.title}
              </p>
              <p className="mt-1.5 text-[0.66rem] text-ink-subtle">
                {percent ? `${percent}% watched` : "In progress"}
                {anime.totalEpisodes
                  ? ` · ${formatEpisodeCount(anime.totalEpisodes)}`
                  : ""}
              </p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
