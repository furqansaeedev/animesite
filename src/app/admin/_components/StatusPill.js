const TONES = {
  gold: "border-gold-500/30 bg-gold-500/10 text-gold-200",
  green: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
  sky: "border-sky-500/25 bg-sky-500/10 text-sky-300",
  red: "border-red-500/25 bg-red-500/10 text-red-300",
  muted: "border-white/10 bg-white/5 text-ink-subtle",
};

const LABEL_TONES = {
  Published: "green",
  Approved: "green",
  Active: "green",
  Live: "green",
  Current: "gold",
  Draft: "muted",
  Unpublished: "muted",
  Inactive: "muted",
  Disabled: "red",
  Pending: "sky",
  Rejected: "red",
  ADMIN: "gold",
  USER: "muted",
  Airing: "green",
  Completed: "sky",
  Upcoming: "sky",
  Hiatus: "red",
};

export default function StatusPill({ label, tone }) {
  const resolved = TONES[tone ?? LABEL_TONES[label] ?? "muted"];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.16em] ${resolved}`}
    >
      {label}
    </span>
  );
}
