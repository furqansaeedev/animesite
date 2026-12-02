import { Star } from "lucide-react";
import {
  ANIME_STATUS_LABELS,
  ANIME_STATUS_TONES,
  ANIME_TYPE_LABELS,
} from "@/lib/anime-meta";
import { formatRating } from "@/lib/format";

const badgeBase =
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.14em]";

export function StatusPill({ status, className = "" }) {
  return (
    <span
      className={`${badgeBase} ${
        ANIME_STATUS_TONES[status] ?? "border-white/10 bg-white/5 text-ink-muted"
      } ${className}`}
    >
      {ANIME_STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function TypePill({ type, className = "" }) {
  return (
    <span
      className={`${badgeBase} border-white/10 bg-white/5 text-ink-muted ${className}`}
    >
      {ANIME_TYPE_LABELS[type] ?? type}
    </span>
  );
}

export function RatingPill({ rating, className = "" }) {
  const value = formatRating(rating);
  if (!value) return null;

  return (
    <span
      className={`${badgeBase} border-gold-500/30 bg-gold-500/10 text-gold-200 ${className}`}
    >
      <Star className="h-3 w-3 fill-current" aria-hidden="true" />
      {value}
    </span>
  );
}
