import Link from "next/link";
import { MessageSquare } from "lucide-react";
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
import ReviewActions from "./_components/ReviewActions";

export const metadata = {
  title: "Reviews",
};

const STATUS_TABS = [
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "", label: "All" },
];


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function AdminReviewsPage({ searchParams }) {
  await requireAdminPage("reviews.moderate");
  const params = toURLSearchParams(await searchParams);

  const statusParam = params.get("status");
  const status = ["PENDING", "APPROVED", "REJECTED"].includes(statusParam)
    ? statusParam
    : statusParam === "all"
      ? ""
      : "PENDING";
  const q = (params.get("q") ?? "").trim();
  const pagination = getPagination(params);

  const where = {
    ...(status ? { status } : {}),
    ...(q
      ? {
          OR: [
            { body: { contains: q, mode: "insensitive" } },
            { user: { username: { contains: q, mode: "insensitive" } } },
            { anime: { title: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const prisma = getPrisma();
  const [rows, total, grouped] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: pagination.skip,
      take: pagination.take,
      select: {
        id: true,
        rating: true,
        body: true,
        status: true,
        createdAt: true,
        moderatedAt: true,
        user: { select: { id: true, username: true } },
        anime: { select: { title: true, slug: true } },
        moderatedBy: { select: { username: true } },
      },
    }),
    prisma.review.count({ where }),
    prisma.review.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const counts = { PENDING: 0, APPROVED: 0, REJECTED: 0 };
  for (const entry of grouped) counts[entry.status] = entry._count._all;

  const meta = getPaginationMeta({
    page: pagination.page,
    pageSize: pagination.pageSize,
    total,
  });

  return (
    <div className="mx-auto w-full max-w-5xl">
      <AdminPageHeader
        eyebrow="Community"
        title="Reviews"
        description="Reviews stay hidden until approved. Only approved reviews appear on anime pages."
      />

      <div className="mt-8 flex flex-wrap items-center gap-2">
        {STATUS_TABS.map((tab) => {
          const href = tab.value
            ? `/admin/reviews?status=${tab.value}`
            : "/admin/reviews?status=all";
          const active = tab.value === status;
          const count = tab.value ? counts[tab.value] : null;
          return (
            <Link
              key={tab.label}
              href={href}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? "border-gold-500/50 bg-gold-500/15 text-gold-200"
                  : "border-white/10 text-ink-muted hover:border-gold-500/30 hover:text-ink"
              }`}
            >
              {tab.label}
              {count !== null ? ` (${count})` : ""}
            </Link>
          );
        })}
      </div>

      <div className="mt-4">
        <FilterBar
          action="/admin/reviews"
          clearHref={`/admin/reviews?status=${status || "all"}`}
        >
          <input type="hidden" name="status" value={status || "all"} />
          <div>
            <label htmlFor="q" className="filter-label">
              Search
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Review text, author or anime"
              className="input w-72"
            />
          </div>
        </FilterBar>
      </div>

      {rows.length ? (
        <>
          <ol className="mt-6 space-y-4">
            {rows.map((review) => (
              <li key={review.id} className="surface p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-gold-500/30 bg-gold-500/10 px-2.5 py-0.5 text-xs font-semibold text-gold-200">
                    {review.rating}/10
                  </span>
                  <StatusPill label={review.status} />
                  <Link
                    href={`/anime/${review.anime.slug}`}
                    target="_blank"
                    className="text-sm font-medium text-ink transition hover:text-gold-200"
                  >
                    {review.anime.title}
                  </Link>
                  <span className="text-xs text-ink-subtle">
                    by @{review.user.username} ·{" "}
                    {formatRelativeDate(review.createdAt)}
                    {review.moderatedBy && review.moderatedAt
                      ? ` · ${review.status.toLowerCase()} by @${review.moderatedBy.username}`
                      : ""}
                  </span>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-muted">
                  {review.body}
                </p>
                <div className="mt-4">
                  <ReviewActions reviewId={review.id} />
                </div>
              </li>
            ))}
          </ol>
          <Pagination
            basePath="/admin/reviews"
            params={Object.fromEntries(params.entries())}
            meta={meta}
          />
        </>
      ) : (
        <div className="mt-6">
          <EmptyPanel
            icon={MessageSquare}
            title={
              status === "PENDING"
                ? "Nothing to review"
                : "No reviews match"
            }
            description={
              status === "PENDING"
                ? "New member reviews will appear here for approval."
                : "Try another status or clear the search."
            }
          />
        </div>
      )}
    </div>
  );
}
