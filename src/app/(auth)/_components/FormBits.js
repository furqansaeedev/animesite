export function TextField({
  id,
  label,
  type = "text",
  error,
  autoComplete,
  placeholder,
  inputMode,
  registration,
  hint,
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label
          htmlFor={id}
          className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted"
        >
          {label}
        </label>
        {hint}
      </div>
      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        inputMode={inputMode}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`input mt-2 ${
          error
            ? "border-red-400/60 focus:border-red-400/70 focus:ring-red-400/20"
            : ""
        }`}
        {...registration}
      />
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const TONES = {
  error: "border-red-400/30 bg-red-500/10 text-red-200",
  success: "border-emerald-400/30 bg-emerald-500/10 text-emerald-200",
  info: "border-gold-500/30 bg-gold-500/10 text-gold-200",
};

export function AuthNotice({ tone = "info", icon: Icon, title, children }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed ${TONES[tone] ?? TONES.info}`}
    >
      {Icon ? <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> : null}
      <div>
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className={title ? "mt-1" : ""}>{children}</div> : null}
      </div>
    </div>
  );
}
