import { Suspense } from "react";
import { Sparkles } from "lucide-react";
import AnimeGrid from "../_components/catalog/AnimeGrid";
import EmptyState from "../_components/catalog/EmptyState";
import Pagination from "../_components/catalog/Pagination";
import { PageSkeleton } from "../_components/catalog/Skeletons";
import { queryAnimeList } from "@/lib/catalog";
import { getPrisma } from "@/lib/prisma";
import { toURLSearchParams } from "@/lib/search-params";

export const metadata = {
  title: "Miraculous",
  description:
    "Every published Miraculous title in the AIME catalog — seasons, specials and films, matched by name.",
};

async function MiraculousContent({ searchParams }) {
  const query = toURLSearchParams(await searchParams);

  const { items, pagination } = await queryAnimeList(getPrisma(), query, {
    lockedQuery: "Miraculous",
  });

  return (
    <div className="shell py-12 lg:py-16">
      <header className="max-w-3xl animate-fade-up">
        <p className="eyebrow">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Collection
        </p>
        <h1 className="page-title mt-4">Miraculous</h1>
        <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
          Seasons, specials and films from the Miraculous universe. Every
          published title whose name includes “Miraculous” appears here
          automatically.
        </p>
      </header>

      {items.length ? (
        <>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-ink-subtle">
              {pagination.total === 1 ? "1 title" : `${pagination.total} titles`}
            </p>
            <p className="text-xs text-ink-subtle">
              Page {pagination.page} of {pagination.totalPages}
            </p>
          </div>

          <AnimeGrid items={items} className="mt-6" />

          <Pagination
            pagination={pagination}
            basePath="/miraculous"
            searchParams={query}
          />
        </>
      ) : (
        <EmptyState
          icon={Sparkles}
          title="No Miraculous titles yet"
          description="Publish a title with “Miraculous” in its name and it will appear here automatically. Nothing is listed until it is real."
          action={{ href: "/series", label: "Browse all anime" }}
          className="mt-8"
        />
      )}
    </div>
  );
}

export default function MiraculousPage({ searchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MiraculousContent searchParams={searchParams} />
    </Suspense>
  );
}
