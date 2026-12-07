import Link from "next/link";
import { ExternalLink, ListVideo, Pencil, Plus } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import { getPagination, getPaginationMeta } from "@/lib/pagination";
import { toURLSearchParams } from "@/lib/search-params";
import { formatDuration, formatUtcDate } from "@/lib/format";
import AdminPageHeader from "../_components/AdminPageHeader";
import EmptyPanel from "../_components/EmptyPanel";
import FilterBar from "../_components/FilterBar";
import Pagination from "../_components/Pagination";
import StatusPill from "../_components/StatusPill";

export const metadata = {
  title: "Episodes",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function AdminEpisodesPage({ searchParams }) {
  await requireAdminPage("episodes.manage");
  const params = toURLSearchParams(await searchParams);

  const q = (params.get("q") ?? "").trim();
  const animeId = params.get("animeId") ?? "";
  const state = ["published", "draft"].includes(params.get("state"))
    ? params.get("state")
    : "";
  const pagination = getPagination(params);

  const where = {
    ...(q ? { title: { contains: q, mode: "insensitive" } } : {}),
    ...(animeId ? { animeId } : {}),
    ...(state === "published" ? { isPublished: true } : {}),
    ...(state === "draft" ? { isPublished: false } : {}),
  };

  const prisma = getPrisma();
  const [rows, total, animeOptions] = await Promise.all([
    prisma.episode.findMany({
      where,
      orderBy: [{ anime: { title: "asc" } }, { number: "asc" }],
      skip: pagination.skip,
      take: pagination.take,
      select: {
        id: true,
        number: true,
        title: true,
        durationSeconds: true,
        airDate: true,
        isPublished: true,
        anime: { select: { id: true, title: true, slug: true } },
        _count: { select: { mediaAssets: true } },
      },
    }),
    prisma.episode.count({ where }),
    prisma.anime.findMany({
      orderBy: { title: "asc" },
      select: { id: true, title: true },
    }),
  ]);

  const meta = getPaginationMeta({
    page: pagination.page,
    pageSize: pagination.pageSize,
    total,
  });
  const hasFilters = Boolean(q || animeId || state);
  const newHref = animeId
    ? `/admin/episodes/new?animeId=${animeId}`
    : "/admin/episodes/new";

  return (
    <div className="mx-auto w-full max-w-6xl">
      <AdminPageHeader
        eyebrow="Catalog"
        title="Episodes"
        description="Manage episode metadata and attach playable media sources."
        actions={
          <Link href={newHref} className="btn btn-gold btn-sm">
            <Plus className="h-4 w-4" aria-hidden="true" />
            New episode
          </Link>
        }
      />

      <div className="mt-8">
        <FilterBar action="/admin/episodes" clearHref="/admin/episodes">
          <div>
            <label htmlFor="q" className="filter-label">
              Search
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Episode title"
              className="input w-56"
            />
          </div>
          <div>
            <label htmlFor="animeId" className="filter-label">
              Anime
            </label>
            <select
              id="animeId"
              name="animeId"
              defaultValue={animeId}
              className="input w-60"
            >
              <option value="">All anime</option>
              {animeOptions.map((anime) => (
                <option key={anime.id} value={anime.id}>
                  {anime.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="state" className="filter-label">
              Status
            </label>
            <select
              id="state"
              name="state"
              defaultValue={state}
              className="input w-36"
            >
              <option value="">All</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </FilterBar>
      </div>

      {rows.length ? (
        <>
          <ol className="mt-6 divide-y divide-white/5">
            {rows.map((episode) => (
              <li
                key={episode.id}
                className="flex flex-wrap items-center gap-4 py-4"
              >
                <span className="grid h-10 w-12 shrink-0 place-items-center rounded-lg border border-gold-500/25 bg-gold-500/10 text-sm font-semibold text-gold-200">
                  {episode.number}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/episodes/${episode.id}`}
                      className="truncate text-sm font-medium text-ink transition hover:text-gold-200"
                    >
                      {episode.title}
                    </Link>
                    <StatusPill
                      label={episode.isPublished ? "Published" : "Draft"}
                    />
                  </div>
                  <p className="mt-1 text-xs text-ink-subtle">
                    {episode.anime.title}
                    {episode.airDate
                      ? ` · aired ${formatUtcDate(episode.airDate)}`
                      : ""}
                    {episode.durationSeconds
                      ? ` · ${formatDuration(episode.durationSeconds)}`
                      : ""}
                    {" · "}
                    {episode._count.mediaAssets} source
                    {episode._count.mediaAssets === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/admin/episodes/${episode.id}`}
                    className="btn btn-outline btn-sm"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </Link>
                  {episode.isPublished ? (
                    <Link
                      href={`/watch/${episode.anime.slug}?ep=${episode.number}`}
                      target="_blank"
                      className="btn btn-ghost btn-sm"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      Watch
                    </Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
          <Pagination
            basePath="/admin/episodes"
            params={Object.fromEntries(params.entries())}
            meta={meta}
          />
        </>
      ) : (
        <div className="mt-6">
          <EmptyPanel
            icon={ListVideo}
            title={
              hasFilters ? "No episodes match these filters" : "No episodes yet"
            }
            description={
              hasFilters
                ? "Try a different search or clear the filters."
                : "Add the first episode and attach its video source."
            }
          >
            {hasFilters ? (
              <Link href="/admin/episodes" className="btn btn-outline btn-sm">
                Clear filters
              </Link>
            ) : (
              <Link href="/admin/episodes/new" className="btn btn-gold btn-sm">
                <Plus className="h-4 w-4" aria-hidden="true" />
                New episode
              </Link>
            )}
          </EmptyPanel>
        </div>
      )}
    </div>
  );
}
