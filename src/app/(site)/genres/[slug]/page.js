import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Tags } from "lucide-react";
import AnimeGrid from "../../_components/catalog/AnimeGrid";
import EmptyState from "../../_components/catalog/EmptyState";
import Pagination from "../../_components/catalog/Pagination";
import { PageSkeleton } from "../../_components/catalog/Skeletons";
import { queryAnimeList } from "@/lib/catalog";
import { getPrisma } from "@/lib/prisma";
import { toURLSearchParams } from "@/lib/search-params";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const genre = await getPrisma().genre.findUnique({
    where: { slug },
    select: { name: true, description: true },
  });

  if (!genre) return { title: "Genre" };

  return {
    title: `${genre.name} Anime`,
    description:
      genre.description ??
      `Browse ${genre.name} anime in the AIME catalog, with filters for year, type, status and rating.`,
  };
}

async function GenreContent({ params, searchParams }) {
  const { slug } = await params;
  const query = toURLSearchParams(await searchParams);
  const prisma = getPrisma();

  const genre = await prisma.genre.findUnique({
    where: { slug },
    select: { id: true, name: true, slug: true, description: true },
  });

  if (!genre) notFound();

  const { items, pagination } = await queryAnimeList(prisma, query, {
    lockedGenre: slug,
  });

  return (
    <div className="shell py-12 lg:py-16">
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs text-ink-subtle"
      >
        <Link href="/#genres" className="transition hover:text-gold-200">
          Genres
        </Link>
        <ChevronRight className="h-3 w-3" aria-hidden="true" />
        <span aria-current="page" className="text-ink-muted">
          {genre.name}
        </span>
      </nav>

      <header className="mt-6 max-w-3xl animate-fade-up">
        <p className="eyebrow">
          <Tags className="h-3.5 w-3.5" aria-hidden="true" />
          Genre
        </p>
        <h1 className="page-title mt-4">{genre.name} anime</h1>
        {genre.description ? (
          <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
            {genre.description}
          </p>
        ) : null}
      </header>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-2">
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
          icon={Tags}
          title={`No ${genre.name} anime yet`}
          description="This genre will fill up as published titles are tagged with it."
          action={{ href: "/#genres", label: "Browse genres" }}
          className="mt-6"
        />
      )}

      <Pagination
        pagination={pagination}
        basePath={`/genres/${genre.slug}`}
        searchParams={query}
      />
    </div>
  );
}

export default function GenrePage({ params, searchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <GenreContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
