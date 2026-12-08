import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Library } from "lucide-react";
import AnimeGrid from "../../_components/catalog/AnimeGrid";
import AzBar, { azHref } from "../../_components/AzBar";
import EmptyState from "../../_components/catalog/EmptyState";
import Pagination from "../../_components/catalog/Pagination";
import { PageSkeleton } from "../../_components/catalog/Skeletons";
import { animeCardSelect } from "@/lib/catalog";
import { getPrisma } from "@/lib/prisma";
import { getPagination, getPaginationMeta } from "@/lib/pagination";
import { toURLSearchParams } from "@/lib/search-params";

function resolveLetter(raw) {
  if (raw === "hash") return "#";
  const letter = (raw ?? "").toUpperCase();
  return /^[A-Z]$/.test(letter) ? letter : null;
}

export async function generateMetadata({ params }) {
  const letter = resolveLetter((await params).letter);
  if (!letter) return { title: "Browse" };

  return {
    title: letter === "#" ? "Browse 0–9 and symbols" : `Browse ${letter}`,
    description:
      "Every published AIME title grouped by its first character, backed by live catalog queries.",
  };
}

async function BrowseLetterContent({ params, searchParams }) {
  const letter = resolveLetter((await params).letter);
  if (!letter) notFound();

  const prisma = getPrisma();
  const { page, pageSize } = getPagination(
    toURLSearchParams(await searchParams),
  );

  const where =
    letter === "#"
      ? { isPublished: true }
      : {
          isPublished: true,
          title: { startsWith: letter, mode: "insensitive" },
        };

  // Titles starting with a digit or symbol can't be expressed as a Prisma
  // prefix filter, so they are matched in memory before pagination.
  let matches = null;
  let total;
  if (letter === "#") {
    const rows = await prisma.anime.findMany({
      where,
      orderBy: { title: "asc" },
      select: animeCardSelect,
    });
    matches = rows.filter((anime) => !/^[a-z]/i.test(anime.title.trim()));
    total = matches.length;
  } else {
    total = await prisma.anime.count({ where });
  }

  const pagination = getPaginationMeta({ page, pageSize, total });
  const skip = (pagination.page - 1) * pageSize;

  const items = matches
    ? matches.slice(skip, skip + pageSize)
    : await prisma.anime.findMany({
        where,
        orderBy: { title: "asc" },
        skip,
        take: pageSize,
        select: animeCardSelect,
      });

  const letterLabel = letter === "#" ? "a number or symbol" : `“${letter}”`;

  return (
    <div className="shell py-12 lg:py-16">
      <header className="max-w-3xl animate-fade-up">
        <p className="eyebrow">
          <Library className="h-3.5 w-3.5" aria-hidden="true" />
          A–Z browse
        </p>
        <h1 className="page-title mt-4">
          Titles starting with <span className="text-gold-300">{letter}</span>
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
          Every published title whose name begins with {letterLabel}. Pick another
          character below to jump elsewhere in the catalog.
        </p>
      </header>

      <div className="surface mt-8 p-4 sm:p-5">
        <AzBar active={letter} />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-ink-subtle">
          {pagination.total === 1 ? "1 title" : `${pagination.total} titles`}
        </p>
        <p className="text-xs text-ink-subtle">
          Page {pagination.page} of {pagination.totalPages}
        </p>
      </div>

      {items.length ? (
        <AnimeGrid items={items} className="mt-6" />
      ) : (
        <EmptyState
          icon={Library}
          title={`No titles start with ${letterLabel}`}
          description="Titles appear here once they are published in the catalog. Check back as the library grows."
          className="mt-6"
        />
      )}

      <Pagination
        pagination={pagination}
        basePath={azHref(letter)}
        searchParams={new URLSearchParams()}
      />
    </div>
  );
}

export default function BrowseLetterPage({ params, searchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BrowseLetterContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
