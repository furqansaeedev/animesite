import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

function buildHref(basePath, params, page) {
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(params ?? {})) {
    if (value == null || value === "" || key === "page") continue;
    query.set(key, String(value));
  }

  if (page > 1) {
    query.set("page", String(page));
  }

  const search = query.toString();
  return search ? `${basePath}?${search}` : basePath;
}

export default function Pagination({ basePath, params, meta }) {
  if (!meta || meta.totalPages <= 1) return null;

  const { page, totalPages } = meta;
  const from = (page - 1) * meta.pageSize + 1;
  const to = Math.min(page * meta.pageSize, meta.total);

  return (
    <nav
      className="flex flex-wrap items-center justify-between gap-3 pt-4"
      aria-label="Pagination"
    >
      <p className="text-xs text-ink-subtle">
        Showing {from}–{to} of {meta.total}
      </p>
      <div className="flex items-center gap-2">
        {meta.hasPreviousPage ? (
          <Link
            href={buildHref(basePath, params, page - 1)}
            className="btn btn-outline btn-sm"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Previous
          </Link>
        ) : (
          <span className="btn btn-outline btn-sm pointer-events-none opacity-40">
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Previous
          </span>
        )}
        <span className="text-xs text-ink-subtle">
          Page {page} of {totalPages}
        </span>
        {meta.hasNextPage ? (
          <Link
            href={buildHref(basePath, params, page + 1)}
            className="btn btn-outline btn-sm"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        ) : (
          <span className="btn btn-outline btn-sm pointer-events-none opacity-40">
            Next
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        )}
      </div>
    </nav>
  );
}
