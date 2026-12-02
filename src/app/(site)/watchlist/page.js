import { Suspense } from "react";
import { connection } from "next/server";
import { Bookmark } from "lucide-react";
import AnimeCard from "../_components/catalog/AnimeCard";
import EmptyState from "../_components/catalog/EmptyState";
import Pagination from "../_components/catalog/Pagination";
import { PageSkeleton } from "../_components/catalog/Skeletons";
import RemoveWatchlistButton from "./RemoveWatchlistButton";
import { requireUser } from "@/lib/getCurrentUser";
import { getWatchlistPage } from "@/lib/library";
import { getPrisma } from "@/lib/prisma";
import { toURLSearchParams } from "@/lib/search-params";

export const metadata = {
  title: "My Watchlist",
  description: "Anime you saved to watch on AIME.",
  robots: { index: false, follow: false },
};

async function WatchlistContent({ searchParams }) {
  await connection();
  const user = await requireUser("/watchlist");
  const params = toURLSearchParams(await searchParams);
  const { items, pagination } = await getWatchlistPage(
    getPrisma(),
    user.id,
    params,
  );

  return (
    <div className="shell py-12 lg:py-16">
      <header className="max-w-3xl animate-fade-up">
        <p className="eyebrow">
          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
          Your library
        </p>
        <h1 className="page-title mt-4">My watchlist</h1>
        <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
          Titles you saved for later. Remove anything you have finished or no
          longer want to track.
        </p>
      </header>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-ink-subtle">
          {pagination.total === 1
            ? "1 saved title"
            : `${pagination.total} saved titles`}
        </p>
        {pagination.totalPages > 1 ? (
          <p className="text-xs text-ink-subtle">
            Page {pagination.page} of {pagination.totalPages}
          </p>
        ) : null}
      </div>

      {items.length ? (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
          {items.map((anime, index) => (
            <div key={anime.id}>
              <AnimeCard anime={anime} priority={index < 4} />
              <RemoveWatchlistButton animeId={anime.id} title={anime.title} />
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Bookmark}
          title="Your watchlist is empty"
          description="Save anime from any title page to build your personal queue. Nothing is added automatically."
          action={{ href: "/series", label: "Browse anime" }}
          className="mt-6"
        />
      )}

      <Pagination
        pagination={pagination}
        basePath="/watchlist"
        searchParams={params}
      />
    </div>
  );
}

export default function WatchlistPage({ searchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <WatchlistContent searchParams={searchParams} />
    </Suspense>
  );
}
