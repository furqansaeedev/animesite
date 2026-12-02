import Link from "next/link";

export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = "",
}) {
  return (
    <div
      className={`surface px-6 py-14 text-center sm:px-10 ${className}`}
    >
      {Icon ? (
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-gold-500/25 bg-gold-500/10 text-gold-300">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      ) : null}
      <h2 className="mt-5 text-lg font-semibold text-ink">{title}</h2>
      {description ? (
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
          {description}
        </p>
      ) : null}
      {action ? (
        <div className="mt-6 flex justify-center">
          <Link href={action.href} className="btn btn-outline btn-sm">
            {action.label}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
