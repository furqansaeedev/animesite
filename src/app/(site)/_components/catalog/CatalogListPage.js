import { Library } from "lucide-react";
import AnimeGrid from "./AnimeGrid";
import EmptyState from "./EmptyState";
import Pagination from "./Pagination";
import { queryAnimeList } from "@/lib/catalog";
import { getPrisma } from "@/lib/prisma";
import { toURLSearchParams } from "@/lib/search-params";

export default async function CatalogListPage({
  searchParams,
  lockedType,
  basePath,
  eyebrow,
  title,
  description,
  icon: Icon = Library,
}) {
  const params = toURLSearchParams(await searchParams);
  params.delete("type");

  const queryParams = new URLSearchParams(params);
  queryParams.set("type", lockedType);

  const { items, pagination } = await queryAnimeList(
    getPrisma(),
    queryParams,
  );

  return (
    <div className="shell py-12 lg:py-16">
      <header className="max-w-3xl animate-fade-up">
        <p className="eyebrow">
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          {eyebrow}
        </p>
        <h1 className="page-title mt-4">{title}</h1>
        <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
          {description}
        </p>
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
          icon={Icon}
          title={`No published ${title.toLowerCase()} yet`}
          description="Titles appear here once they are published in the catalog. Nothing is listed until it is real."
          className="mt-6"
        />
      )}

      <Pagination
        pagination={pagination}
        basePath={basePath}
        searchParams={params}
      />
    </div>
  );
}
