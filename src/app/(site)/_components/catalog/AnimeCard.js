import Link from "next/link";
import { Star } from "lucide-react";
import PosterImage from "./PosterImage";
import {
  ANIME_STATUS_LABELS,
  ANIME_STATUS_TONES,
  ANIME_TYPE_LABELS,
} from "@/lib/anime-meta";
import { formatRating } from "@/lib/format";

export default function AnimeCard({ anime, priority = false, className = "" }) {
  const rating = formatRating(anime.rating);

  return (
    <article className={`group ${className}`}>
      <Link href={`/anime/${anime.slug}`} className="block">
        <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-white/5 bg-midnight-900 shadow-card transition duration-500 ease-cinematic group-hover:-translate-y-1 group-hover:border-gold-500/40">
          <PosterImage
            src={anime.posterUrl}
            alt={`${anime.title} poster`}
            priority={priority}
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 220px"
            className="transition duration-700 ease-cinematic group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night-950/90 via-night-950/10 to-night-950/20"
          />
          <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
            <span className="rounded-full border border-white/10 bg-night-950/70 px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.18em] text-ink-muted backdrop-blur">
              {ANIME_TYPE_LABELS[anime.type] ?? anime.type}
            </span>
            {rating ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-gold-500/30 bg-night-950/75 px-2 py-0.5 text-[0.66rem] font-semibold text-gold-200 backdrop-blur">
                <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                {rating}
              </span>
            ) : null}
          </div>
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 p-3">
            <span
              className={`rounded-full border px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.14em] backdrop-blur ${
                ANIME_STATUS_TONES[anime.status] ??
                "border-white/10 bg-night-950/70 text-ink-muted"
              }`}
            >
              {ANIME_STATUS_LABELS[anime.status] ?? anime.status}
            </span>
            {anime.totalEpisodes ? (
              <span className="text-[0.6rem] font-medium text-ink-muted">
                {anime.totalEpisodes} eps
              </span>
            ) : null}
          </div>
        </div>
        <h3 className="mt-3 line-clamp-2 text-sm font-semibold leading-snug text-ink transition duration-300 group-hover:text-gold-200">
          {anime.title}
        </h3>
        <p className="mt-1 text-xs text-ink-subtle">
          {anime.releaseYear ?? "Year TBA"}
        </p>
      </Link>
    </article>
  );
}
