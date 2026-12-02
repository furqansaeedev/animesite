import { Search } from "lucide-react";
import AnimeGrid from "../_components/catalog/AnimeGrid";
import EmptyState from "../_components/catalog/EmptyState";
import Pagination from "../_components/catalog/Pagination";
import { queryAnimeList } from "@/lib/catalog";
import { getPrisma } from "@/lib/prisma";
import { toURLSearchParams } from "@/lib/search-params";

export default async function SearchResults({ searchParams }) {
  const params = toURLSearchParams(await searchParams);
  const q = (params.get("q") ?? "").trim();

  const { items, pagination } = await queryAnimeList(getPrisma(), params);

  return (
    <div>
      {items.length ? (
        <AnimeGrid items={items} />
      ) : (
        <EmptyState
          icon={Search}
          title={`No results for “${q}”`}
          description="Try a different title, check the spelling, or browse the full catalog."
          action={{ href: "/series", label: "Browse all anime" }}
        />
      )}

      <Pagination
        pagination={pagination}
        basePath="/search"
        searchParams={params}
      />
    </div>
  );
}
