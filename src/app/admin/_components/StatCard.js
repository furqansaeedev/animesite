export default function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = "gold",
}) {
  return (
    <article className="surface p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[0.62rem] font-semibold uppercase tracking-[0.24em] text-ink-subtle">
          {label}
        </p>
        {Icon ? (
          <Icon className="h-4 w-4 text-gold-400/70" aria-hidden="true" />
        ) : null}
      </div>
      <p className="mt-4 text-3xl font-semibold text-ink">{value}</p>
      {detail ? (
        <p className="mt-1 text-xs text-ink-subtle">{detail}</p>
      ) : null}
    </article>
  );
}
