import Link from "next/link";
import {
  Clapperboard,
  ExternalLink,
  Pencil,
  Plus,
} from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import { getPagination, getPaginationMeta } from "@/lib/pagination";
import { toURLSearchParams } from "@/lib/search-params";
import { formatRelativeDate } from "@/lib/format";
import {
  ANIME_SORTS,
  ANIME_STATUSES,
  ANIME_TYPES,
} from "@/lib/validation/admin";
import AdminPageHeader from "../_components/AdminPageHeader";
import EmptyPanel from "../_components/EmptyPanel";
import FilterBar from "../_components/FilterBar";
import Pagination from "../_components/Pagination";
import StatusPill from "../_components/StatusPill";

export const metadata = {
  title: "Anime",
};

const STATUS_LABELS = {
  ONGOING: "Ongoing",
  COMPLETED: "Completed",
  UPCOMING: "Upcoming",
  HIATUS: "Hiatus",
};

const SORT_LABELS = {
  newest: "Recently updated",
  oldest: "Oldest first",
  title: "Title A–Z",
  rating: "Highest rated",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function AdminAnimePage({ searchParams }) {
  await requireAdminPage("anime.manage");
  const params = toURLSearchParams(await searchParams);

  const q = (params.get("q") ?? "").trim();
  const status = ANIME_STATUSES.includes(params.get("status"))
    ? params.get("status")
    : "";
  const type = ANIME_TYPES.includes(params.get("type"))
    ? params.get("type")
    : "";
  const genreId = params.get("genreId") ?? "";
  const seasonId = params.get("seasonId") ?? "";
  const sort = ANIME_SORTS.includes(params.get("sort"))
    ? params.get("sort")
    : "newest";
  const pagination = getPagination(params);

  const where = {
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { nativeTitle: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(status ? { status } : {}),
    ...(type ? { type } : {}),
    ...(genreId ? { genres: { some: { genreId } } } : {}),
    ...(seasonId ? { seasonId } : {}),
  };

  const orderBy =
    sort === "oldest"
      ? { createdAt: "asc" }
      : sort === "title"
        ? { title: "asc" }
        : sort === "rating"
          ? { rating: { sort: "desc", nulls: "last" } }
          : { updatedAt: "desc" };

  const prisma = getPrisma();
  const [rows, total, genres, seasons] = await Promise.all([
    prisma.anime.findMany({
      where,
      orderBy,
      skip: pagination.skip,
      take: pagination.take,
      select: {
        id: true,
        title: true,
        slug: true,
        posterUrl: true,
        type: true,
        status: true,
        releaseYear: true,
        isPublished: true,
        isFeatured: true,
        updatedAt: true,
        season: { select: { name: true } },
        genres: { select: { genre: { select: { name: true } } } },
        _count: { select: { episodes: true } },
      },
    }),
    prisma.anime.count({ where }),
    prisma.genre.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.season.findMany({
      orderBy: [{ year: "desc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
  ]);

  const meta = getPaginationMeta({
    page: pagination.page,
    pageSize: pagination.pageSize,
    total,
  });
  const hasFilters = Boolean(q || status || type || genreId || seasonId);

  return (
    <div className="mx-auto w-full max-w-6xl">
      <AdminPageHeader
        eyebrow="Catalog"
        title="Anime"
        description="Create, edit and publish anime titles. Drafts stay hidden from visitors."
        actions={
          <Link href="/admin/anime/new" className="btn btn-gold btn-sm">
            <Plus className="h-4 w-4" aria-hidden="true" />
            New anime
          </Link>
        }
      />

      <div className="mt-8">
        <FilterBar action="/admin/anime" clearHref="/admin/anime">
          <div>
            <label htmlFor="q" className="filter-label">
              Search
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Title or slug"
              className="input w-56"
            />
          </div>
          <div>
            <label htmlFor="status" className="filter-label">
              Status
            </label>
            <select
              id="status"
              name="status"
              defaultValue={status}
              className="input w-36"
            >
              <option value="">All</option>
              {ANIME_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {STATUS_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="type" className="filter-label">
              Type
            </label>
            <select
              id="type"
              name="type"
              defaultValue={type}
              className="input w-32"
            >
              <option value="">All</option>
              {ANIME_TYPES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="genreId" className="filter-label">
              Genre
            </label>
            <select
              id="genreId"
              name="genreId"
              defaultValue={genreId}
              className="input w-36"
            >
              <option value="">All</option>
              {genres.map((genre) => (
                <option key={genre.id} value={genre.id}>
                  {genre.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="seasonId" className="filter-label">
              Season
            </label>
            <select
              id="seasonId"
              name="seasonId"
              defaultValue={seasonId}
              className="input w-40"
            >
              <option value="">All</option>
              {seasons.map((season) => (
                <option key={season.id} value={season.id}>
                  {season.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="sort" className="filter-label">
              Sort
            </label>
            <select
              id="sort"
              name="sort"
              defaultValue={sort}
              className="input w-40"
            >
              {ANIME_SORTS.map((value) => (
                <option key={value} value={value}>
                  {SORT_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
        </FilterBar>
      </div>

      {rows.length ? (
        <>
          <ol className="mt-6 divide-y divide-white/5">
            {rows.map((anime) => (
              <li
                key={anime.id}
                className="flex flex-wrap items-center gap-4 py-4"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={anime.posterUrl}
                  alt=""
                  className="h-16 w-12 shrink-0 rounded-lg border border-white/10 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/anime/${anime.id}`}
                      className="truncate text-sm font-medium text-ink transition hover:text-gold-200"
                    >
                      {anime.title}
                    </Link>
                    <StatusPill
                      label={anime.isPublished ? "Published" : "Draft"}
                    />
                    {anime.isFeatured ? (
                      <StatusPill label="Featured" tone="gold" />
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-ink-subtle">
                    {anime.type} · {STATUS_LABELS[anime.status]} ·{" "}
                    {anime.releaseYear ?? "Year TBA"} ·{" "}
                    {anime._count.episodes} episode
                    {anime._count.episodes === 1 ? "" : "s"}
                    {anime.season ? ` · ${anime.season.name}` : ""}
                  </p>
                  <p className="mt-1 text-[0.68rem] text-ink-subtle">
                    {anime.genres.length
                      ? anime.genres.map((entry) => entry.genre.name).join(", ")
                      : "No genres"}
                    {" · "}
                    updated {formatRelativeDate(anime.updatedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/admin/anime/${anime.id}`}
                    className="btn btn-outline btn-sm"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </Link>
                  {anime.isPublished ? (
                    <Link
                      href={`/anime/${anime.slug}`}
                      target="_blank"
                      className="btn btn-ghost btn-sm"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      View
                    </Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
          <Pagination
            basePath="/admin/anime"
            params={Object.fromEntries(params.entries())}
            meta={meta}
          />
        </>
      ) : (
        <div className="mt-6">
          <EmptyPanel
            icon={Clapperboard}
            title={hasFilters ? "No anime match these filters" : "No anime yet"}
            description={
              hasFilters
                ? "Try a different search or clear the filters."
                : "Add your first title to start building the catalog."
            }
          >
            {hasFilters ? (
              <Link href="/admin/anime" className="btn btn-outline btn-sm">
                Clear filters
              </Link>
            ) : (
              <Link href="/admin/anime/new" className="btn btn-gold btn-sm">
                <Plus className="h-4 w-4" aria-hidden="true" />
                New anime
              </Link>
            )}
          </EmptyPanel>
        </div>
      )}
    </div>
  );
}
