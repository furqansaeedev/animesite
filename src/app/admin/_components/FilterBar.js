import Link from "next/link";

export default function FilterBar({ action, clearHref, children }) {
  return (
    <form
      action={action}
      className="surface flex flex-wrap items-end gap-3 p-4"
    >
      {children}
      <div className="flex items-center gap-3 pb-0.5">
        <button type="submit" className="btn btn-outline btn-sm">
          Apply filters
        </button>
        {clearHref ? (
          <Link
            href={clearHref}
            className="text-xs text-ink-subtle transition hover:text-ink"
          >
            Reset
          </Link>
        ) : null}
      </div>
    </form>
  );
}
