import { Suspense } from "react";
import { Palette } from "lucide-react";
import AnimeGrid from "../_components/catalog/AnimeGrid";
import EmptyState from "../_components/catalog/EmptyState";
import Pagination from "../_components/catalog/Pagination";
import { PageSkeleton } from "../_components/catalog/Skeletons";
import { queryAnimeList } from "@/lib/catalog";
import { getPrisma } from "@/lib/prisma";
import { toURLSearchParams } from "@/lib/search-params";

const FALLBACK_DESCRIPTION =
  "Animated adventures for every age. Every published title tagged with the Cartoon genre appears here.";

export const metadata = {
  title: "Cartoon Anime",
  description:
    "Browse every published Cartoon anime in the AIME catalog — animated titles for the whole family, real titles only.",
};

async function CartoonsContent({ searchParams }) {
  const query = toURLSearchParams(await searchParams);
  const prisma = getPrisma();

  const genre = await prisma.genre.findFirst({
    where: { slug: { equals: "cartoon", mode: "insensitive" } },
    select: { slug: true, description: true },
  });

  const { items, pagination } = genre
    ? await queryAnimeList(prisma, query, { lockedGenre: genre.slug })
    : { items: [], pagination: null };

  return (
    <div className="shell py-12 lg:py-16">
      <header className="max-w-3xl animate-fade-up">
        <p className="eyebrow">
          <Palette className="h-3.5 w-3.5" aria-hidden="true" />
          Cartoons
        </p>
        <h1 className="page-title mt-4">Cartoon anime</h1>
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
            basePath="/cartoons"
            searchParams={query}
          />
        </>
      ) : (
        <EmptyState
          icon={Palette}
          title="No cartoon titles yet"
          description="Cartoon titles appear here as soon as they are published and tagged with the Cartoon genre. Nothing is listed until it is real."
          action={{ href: "/series", label: "Browse all anime" }}
          className="mt-8"
        />
      )}
    </div>
  );
}

export default function CartoonsPage({ searchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CartoonsContent searchParams={searchParams} />
    </Suspense>
  );
}
