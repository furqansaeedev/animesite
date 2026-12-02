import Link from "next/link";
import { CalendarRange, Pencil, Plus } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";
import AdminPageHeader from "../_components/AdminPageHeader";
import EmptyPanel from "../_components/EmptyPanel";
import StatusPill from "../_components/StatusPill";

export const metadata = {
  title: "Seasons",
};

const QUARTER_LABELS = {
  WINTER: "Winter",
  SPRING: "Spring",
  SUMMER: "Summer",
  FALL: "Fall",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function AdminSeasonsPage() {
  await requireAdminPage("seasons.manage");
  const seasons = await getPrisma().season.findMany({
    orderBy: [{ year: "desc" }, { quarter: "asc" }],
    select: {
      id: true,
      name: true,
      year: true,
      quarter: true,
      startsAt: true,
      endsAt: true,
      isCurrent: true,
      _count: { select: { anime: true } },
    },
  });

  return (
    <div className="mx-auto w-full max-w-5xl">
      <AdminPageHeader
        eyebrow="Catalog"
        title="Seasons"
        description="Group titles by broadcast season. Assign anime to a season from the anime editor."
        actions={
          <Link href="/admin/seasons/new" className="btn btn-gold btn-sm">
            <Plus className="h-4 w-4" aria-hidden="true" />
            New season
          </Link>
        }
      />

      {seasons.length ? (
        <ol className="mt-8 divide-y divide-white/5">
          {seasons.map((season) => (
            <li
              key={season.id}
              className="flex flex-wrap items-center gap-4 py-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/admin/seasons/${season.id}`}
                    className="truncate text-sm font-medium text-ink transition hover:text-gold-200"
                  >
                    {season.name}
                  </Link>
                  {season.isCurrent ? (
                    <StatusPill label="Current" />
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-ink-subtle">
                  {QUARTER_LABELS[season.quarter]} {season.year}
                  {season.startsAt && season.endsAt
                    ? ` · ${formatDate(season.startsAt)} – ${formatDate(season.endsAt)}`
                    : ""}
                  {" · "}
                  {season._count.anime} title
                  {season._count.anime === 1 ? "" : "s"}
                </p>
              </div>
              <Link
                href={`/admin/seasons/${season.id}`}
                className="btn btn-outline btn-sm"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <div className="mt-8">
          <EmptyPanel
            icon={CalendarRange}
            title="No seasons yet"
            description="Create a season to organise titles by year and quarter."
          >
            <Link href="/admin/seasons/new" className="btn btn-gold btn-sm">
              <Plus className="h-4 w-4" aria-hidden="true" />
              New season
            </Link>
          </EmptyPanel>
        </div>
      )}
    </div>
  );
}
