export default function AuthCard({
  eyebrow = "Members",
  title,
  description,
  children,
  footer,
}) {
  return (
    <div className="w-full max-w-md animate-fade-up">
      <div className="surface px-6 py-8 sm:px-8">
        <p className="eyebrow">
          <span className="h-px w-8 bg-gold-500/50" aria-hidden="true" />
          {eyebrow}
        </p>
        <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            {description}
          </p>
        ) : null}
        <div className="mt-6">{children}</div>
      </div>
      {footer ? (
        <div className="mt-5 text-center text-sm text-ink-muted">{footer}</div>
      ) : null}
    </div>
  );
}
