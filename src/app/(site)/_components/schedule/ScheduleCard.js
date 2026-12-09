import Link from "next/link";
import { CalendarClock } from "lucide-react";
import PosterImage from "../catalog/PosterImage";
import CountdownBadge from "./CountdownBadge";
import LanguagePills from "./LanguagePills";
import {
  ANIME_STATUS_LABELS,
  ANIME_TYPE_LABELS,
  WEEKDAY_LABELS,
  getSeasonLabel,
} from "@/lib/anime-meta";

const STATUS_PILL_TONES = {
  ONGOING: "border-gold-500/40 text-gold-200",
  COMPLETED: "border-emerald-500/30 text-emerald-300",
  UPCOMING: "border-sky-500/30 text-sky-300",
  HIATUS: "border-red-500/30 text-red-300",
};

export default function ScheduleCard({ item }) {
  const seasonLabel = getSeasonLabel(item.season);
  const meta = [seasonLabel, ANIME_TYPE_LABELS[item.type], item.releaseYear]
    .filter(Boolean)
    .join(" · ");
  const isUpcoming = item.status === "UPCOMING";

  let timing;
  if (item.schedule) {
    timing = `Ep ${item.schedule.nextEpisodeNumber ?? "TBA"} · ${
      WEEKDAY_LABELS[item.schedule.dayOfWeek]
    } ${item.schedule.releaseTime} ${item.schedule.timezone}`;
  } else if (isUpcoming) {
    timing = seasonLabel
      ? `Releases ${seasonLabel}`
      : item.releaseYear
        ? `Releases ${item.releaseYear}`
        : "Release date to be announced";
  } else {
    timing = item.totalEpisodes
      ? `${item.totalEpisodes} episodes`
      : "Release slot to be announced";
  }

  const comingSoon = isUpcoming
    ? seasonLabel ?? (item.releaseYear ? String(item.releaseYear) : null)
    : null;

  return (
    <Link
      href={`/anime/${item.slug}`}
      className="surface group flex h-full flex-col overflow-hidden transition duration-300 ease-cinematic hover:-translate-y-0.5 hover:border-gold-500/30"
    >
      <div className="relative aspect-[2/3] w-full">
        <PosterImage
          src={item.thumbnailUrl ?? item.posterUrl}
          alt={`${item.title} poster`}
          sizes="(min-width: 1280px) 300px, (min-width: 640px) 30vw, 45vw"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night-950/95 via-night-950/15 to-night-950/40"
        />
        <span
          className={`absolute left-2.5 top-2.5 rounded-full border bg-night-950/75 px-2 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.14em] backdrop-blur ${
            STATUS_PILL_TONES[item.status] ?? "border-white/10 text-ink-muted"
          }`}
        >
          {ANIME_STATUS_LABELS[item.status] ?? item.status}
        </span>
        {item.nextAirAt ? (
          <span className="absolute inset-x-2.5 bottom-2.5">
            <CountdownBadge target={item.nextAirAt} />
          </span>
        ) : comingSoon ? (
          <span className="absolute inset-x-2.5 bottom-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/25 bg-night-950/80 px-2 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.14em] text-sky-300 backdrop-blur">
              <CalendarClock className="h-3 w-3" aria-hidden="true" />
              Coming {comingSoon}
            </span>
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-ink transition group-hover:text-gold-200">
          {item.title}
        </h3>
        {meta ? (
          <p className="line-clamp-1 text-[0.68rem] text-ink-subtle">{meta}</p>
        ) : null}
        <p className="flex items-start gap-1.5 text-[0.68rem] leading-relaxed text-ink-muted">
          <CalendarClock
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-300"
            aria-hidden="true"
          />
          <span className="line-clamp-2">{timing}</span>
        </p>
        <LanguagePills languages={item.languages} />
      </div>
    </Link>
  );
}
