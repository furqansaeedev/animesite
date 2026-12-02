import Link from "next/link";
import { CalendarClock, Clock } from "lucide-react";
import PosterImage from "../catalog/PosterImage";
import { formatDuration, formatRelativeDate } from "@/lib/format";

export default function EpisodeCard({ episode }) {
  const image =
    episode.thumbnailUrl ??
    episode.anime.bannerUrl ??
    episode.anime.thumbnailUrl ??
    episode.anime.posterUrl;
  const released = formatRelativeDate(episode.airDate);
  const duration = formatDuration(episode.durationSeconds);

  return (
    <article className="group w-64 shrink-0 snap-start">
      <Link
        href={`/watch/${episode.anime.slug}?ep=${episode.number}`}
        className="block"
      >
        <div className="relative aspect-video overflow-hidden rounded-xl border border-white/5 bg-midnight-900">
          <PosterImage
            src={image}
            alt={`${episode.anime.title} episode ${episode.number}`}
            sizes="(max-width: 640px) 80vw, 256px"
            className="transition duration-700 ease-cinematic group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-night-950/80 via-transparent to-night-950/10"
          />
          <span className="absolute left-2.5 top-2.5 rounded-full bg-night-950/80 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-gold-200 backdrop-blur">
            EP {episode.number}
          </span>
          {duration ? (
            <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-night-950/80 px-2 py-0.5 text-[0.6rem] font-medium text-ink-muted backdrop-blur">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {duration}
            </span>
          ) : null}
        </div>

        <h3 className="mt-2.5 line-clamp-1 text-sm font-semibold text-ink transition group-hover:text-gold-200">
          {episode.anime.title}
        </h3>
        <p className="mt-1 line-clamp-1 text-xs text-ink-subtle">
          {episode.title}
        </p>
        {released ? (
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-[0.66rem] text-ink-subtle">
            <CalendarClock className="h-3 w-3" aria-hidden="true" />
            {released}
          </p>
        ) : null}
      </Link>
    </article>
  );
}
