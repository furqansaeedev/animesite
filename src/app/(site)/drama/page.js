import { Suspense } from "react";
import { Tags } from "lucide-react";
import AnimeGrid from "../_components/catalog/AnimeGrid";
import EmptyState from "../_components/catalog/EmptyState";
import Pagination from "../_components/catalog/Pagination";
import { PageSkeleton } from "../_components/catalog/Skeletons";
import { queryAnimeList } from "@/lib/catalog";
import { getPrisma } from "@/lib/prisma";
import { toURLSearchParams } from "@/lib/search-params";

const FALLBACK_DESCRIPTION =
  "Character-led, emotionally charged stories. Every published title tagged with the Drama genre appears here.";

export const metadata = {
  title: "Drama Anime",
  description:
    "Browse every published Drama anime in the AIME catalog — character-led stories, real titles only.",
};

async function DramaContent({ searchParams }) {
  const query = toURLSearchParams(await searchParams);
  const prisma = getPrisma();

  const genre = await prisma.genre.findFirst({
    where: { slug: { equals: "drama", mode: "insensitive" } },
    select: { slug: true, description: true },
  });

  const { items, pagination } = genre
    ? await queryAnimeList(prisma, query, { lockedGenre: genre.slug })
    : { items: [], pagination: null };

  return (
    <div className="shell py-12 lg:py-16">
      <header className="max-w-3xl animate-fade-up">
        <p className="eyebrow">
          <Tags className="h-3.5 w-3.5" aria-hidden="true" />
          Drama
        </p>
        <h1 className="page-title mt-4">Drama anime</h1>
        <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
          {genre?.description ?? FALLBACK_DESCRIPTION}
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
            basePath="/drama"
            searchParams={query}
          />
        </>
      ) : (
        <EmptyState
          icon={Tags}
          title="No Drama anime yet"
          description="Drama titles appear here as soon as they are published and tagged with the Drama genre. Nothing is listed until it is real."
          action={{ href: "/series", label: "Browse all anime" }}
          className="mt-8"
        />
      )}
    </div>
  );
}

export default function DramaPage({ searchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DramaContent searchParams={searchParams} />
    </Suspense>
  );
}
