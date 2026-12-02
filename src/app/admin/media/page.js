import Link from "next/link";
import { ExternalLink, Pencil, Plus, Video } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import { getPagination, getPaginationMeta } from "@/lib/pagination";
import { toURLSearchParams } from "@/lib/search-params";
import { formatRelativeDate } from "@/lib/format";
import AdminPageHeader from "../_components/AdminPageHeader";
import EmptyPanel from "../_components/EmptyPanel";
import FilterBar from "../_components/FilterBar";
import Pagination from "../_components/Pagination";
import StatusPill from "../_components/StatusPill";

export const metadata = {
  title: "Media URLs",
};

const QUALITY_LABELS = {
  Q240: "240p",
  Q360: "360p",
  Q720: "720p",
  Q1080: "1080p",
  UNKNOWN: "Unknown",
};

const KINDS = ["MP4", "HLS", "EMBED"];
const QUALITIES = ["Q240", "Q360", "Q720", "Q1080", "UNKNOWN"];


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function AdminMediaPage({ searchParams }) {
  await requireAdminPage("media.manage");
  const params = toURLSearchParams(await searchParams);

  const q = (params.get("q") ?? "").trim();
  const kind = KINDS.includes(params.get("kind")) ? params.get("kind") : "";
  const quality = QUALITIES.includes(params.get("quality"))
    ? params.get("quality")
    : "";
  const state = ["published", "draft"].includes(params.get("state"))
    ? params.get("state")
    : "";
  const pagination = getPagination(params);

  const where = {
    ...(q
      ? {
          OR: [
            { url: { contains: q, mode: "insensitive" } },
            { label: { contains: q, mode: "insensitive" } },
            { episode: { title: { contains: q, mode: "insensitive" } } },
            {
              episode: {
                anime: { title: { contains: q, mode: "insensitive" } },
              },
            },
          ],
        }
      : {}),
    ...(kind ? { kind } : {}),
    ...(quality ? { quality } : {}),
    ...(state === "published" ? { isPublished: true } : {}),
    ...(state === "draft" ? { isPublished: false } : {}),
  };

  const prisma = getPrisma();
  const [rows, total] = await Promise.all([
    prisma.mediaAsset.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: pagination.skip,
      take: pagination.take,
      select: {
        id: true,
        kind: true,
        quality: true,
        url: true,
        label: true,
        isPublished: true,
        isDownloadable: true,
        createdAt: true,
        episode: {
          select: {
            number: true,
            title: true,
            isPublished: true,
            anime: { select: { id: true, title: true, slug: true } },
          },
        },
      },
    }),
    prisma.mediaAsset.count({ where }),
  ]);

  const meta = getPaginationMeta({
    page: pagination.page,
    pageSize: pagination.pageSize,
    total,
  });
  const hasFilters = Boolean(q || kind || quality || state);

  return (
    <div className="mx-auto w-full max-w-6xl">
      <AdminPageHeader
        eyebrow="Catalog"
        title="Media URLs"
        description="Every playable source stored for episodes. URLs point to your own hosted MP4/HLS files or authorized embeds."
        actions={
          <Link href="/admin/media/new" className="btn btn-gold btn-sm">
            <Plus className="h-4 w-4" aria-hidden="true" />
            New source
          </Link>
        }
      />

      <div className="mt-8">
        <FilterBar action="/admin/media" clearHref="/admin/media">
          <div>
            <label htmlFor="q" className="filter-label">
              Search
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="URL, label or episode"
              className="input w-60"
            />
          </div>
          <div>
            <label htmlFor="kind" className="filter-label">
              Kind
            </label>
            <select
              id="kind"
              name="kind"
              defaultValue={kind}
              className="input w-32"
            >
              <option value="">All</option>
              {KINDS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="quality" className="filter-label">
              Quality
            </label>
            <select
              id="quality"
              name="quality"
              defaultValue={quality}
              className="input w-32"
            >
              <option value="">All</option>
              {QUALITIES.map((value) => (
                <option key={value} value={value}>
                  {QUALITY_LABELS[value]}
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
              className="input w-32"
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
            {rows.map((asset) => (
              <li
                key={asset.id}
                className="flex flex-wrap items-center gap-4 py-4"
              >
                <span className="grid h-11 w-16 shrink-0 place-items-center rounded-lg border border-gold-500/25 bg-gold-500/10 text-xs font-semibold uppercase tracking-wide text-gold-200">
                  {asset.kind} · {QUALITY_LABELS[asset.quality]}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/media/${asset.id}`}
                      className="truncate text-sm font-medium text-ink transition hover:text-gold-200"
                    >
                      {asset.episode.anime.title} · Episode{" "}
                      {asset.episode.number}
                    </Link>
                    <StatusPill
                      label={asset.isPublished ? "Published" : "Draft"}
                    />
                    {asset.isDownloadable ? (
                      <StatusPill label="Downloads" tone="gold" />
                    ) : null}
                  </div>
                  <p className="mt-1 truncate font-mono text-[0.68rem] text-ink-subtle">
                    {asset.url}
                  </p>
                  <p className="mt-1 text-[0.68rem] text-ink-subtle">
                    {asset.episode.title}
                    {asset.label ? ` · ${asset.label}` : ""}
                    {" · added "}
                    {formatRelativeDate(asset.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/admin/media/${asset.id}`}
                    className="btn btn-outline btn-sm"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </Link>
                  <a
                    href={asset.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="btn btn-ghost btn-sm"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    Open
                  </a>
                </div>
              </li>
            ))}
          </ol>
          <Pagination
            basePath="/admin/media"
            params={Object.fromEntries(params.entries())}
            meta={meta}
          />
        </>
      ) : (
        <div className="mt-6">
          <EmptyPanel
            icon={Video}
            title={hasFilters ? "No sources match" : "No media sources yet"}
            description={
              hasFilters
                ? "Adjust the filters to see other sources."
                : "Add a source from an episode page or create one here."
            }
          >
            {hasFilters ? (
              <Link href="/admin/media" className="btn btn-outline btn-sm">
                Clear filters
              </Link>
            ) : (
              <Link href="/admin/media/new" className="btn btn-gold btn-sm">
                <Plus className="h-4 w-4" aria-hidden="true" />
                New source
              </Link>
            )}
          </EmptyPanel>
        </div>
      )}
    </div>
  );
}
