export function Field({
  label,
  htmlFor,
  hint,
  error,
  className = "",
  children,
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="filter-label">
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-xs text-red-300" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-ink-subtle">{hint}</p>
      ) : null}
    </div>
  );
}

export function FormAlert({ tone = "error", children }) {
  const classes =
    tone === "success"
      ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-200"
      : tone === "info"
        ? "border-sky-500/25 bg-sky-500/10 text-sky-200"
        : "border-red-500/25 bg-red-500/10 text-red-200";

  return (
    <div
      className={`rounded-xl border px-4 py-3 text-sm leading-relaxed ${classes}`}
      role="alert"
    >
      {children}
    </div>
  );
}

export function ToggleField({ label, hint, error, htmlFor, children }) {
  return (
    <label
      htmlFor={htmlFor}
      className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-night-900/50 px-4 py-3 transition hover:border-gold-500/30"
    >
      {children}
      <span className="min-w-0">
        <span className="block text-sm font-medium text-ink">{label}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-ink-subtle">
          {error ?? hint}
        </span>
      </span>
    </label>
  );
}
