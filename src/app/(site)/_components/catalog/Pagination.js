import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buildPathWithParams } from "@/lib/search-params";

function getPageItems(current, total) {
  const pages = new Set([1, total, current - 1, current, current + 1]);

  if (current <= 3) {
    pages.add(2);
    pages.add(3);
    pages.add(4);
  }
  if (current >= total - 2) {
    pages.add(total - 1);
    pages.add(total - 2);
    pages.add(total - 3);
  }

  const sorted = [...pages]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);

  const items = [];
  let previous = 0;
  for (const page of sorted) {
    if (previous && page - previous > 1) {
      items.push(`gap-${page}`);
    }
    items.push(page);
    previous = page;
  }

  return items;
}

export default function Pagination({ pagination, basePath, searchParams }) {
  const { page, totalPages, hasPreviousPage, hasNextPage } = pagination;

  if (totalPages <= 1) return null;

  const hrefFor = (target) => {
    const params = new URLSearchParams(searchParams);
    if (target <= 1) {
      params.delete("page");
    } else {
      params.set("page", String(target));
    }
    return buildPathWithParams(basePath, params);
  };

  const pageItems = getPageItems(page, totalPages);
  const navButton =
    "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-full border border-white/10 px-3 text-sm transition duration-300";
  const linkStyle = `${navButton} text-ink-muted hover:border-gold-500/40 hover:text-gold-200`;
  const disabledStyle = `${navButton} cursor-not-allowed border-white/5 text-ink-subtle/50`;

  return (
    <nav
      className="mt-12 flex flex-wrap items-center justify-center gap-2"
      aria-label="Pagination"
    >
      {hasPreviousPage ? (
        <Link
          href={hrefFor(page - 1)}
          className={linkStyle}
          rel="prev"
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Previous</span>
        </Link>
      ) : (
        <span className={disabledStyle} aria-hidden="true">
          <ChevronLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Previous</span>
        </span>
      )}

      {pageItems.map((item) =>
        typeof item === "number" ? (
          <Link
            key={item}
            href={hrefFor(item)}
            aria-label={`Page ${item}`}
            aria-current={item === page ? "page" : undefined}
            className={
              item === page
                ? `${navButton} border-gold-500/50 bg-gold-500/15 font-semibold text-gold-200`
                : `${navButton} border-white/5 text-ink-muted hover:border-gold-500/30 hover:text-ink`
            }
          >
            {item}
          </Link>
        ) : (
          <span
            key={item}
            className="px-1 text-ink-subtle"
            aria-hidden="true"
          >
            …
          </span>
        ),
      )}

      {hasNextPage ? (
        <Link
          href={hrefFor(page + 1)}
          className={linkStyle}
          rel="next"
          aria-label="Next page"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      ) : (
        <span className={disabledStyle} aria-hidden="true">
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-4 w-4" />
        </span>
      )}
    </nav>
  );
}
