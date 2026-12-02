import Link from "next/link";
import { CalendarClock, Pencil, Plus } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import AdminPageHeader from "../_components/AdminPageHeader";
import EmptyPanel from "../_components/EmptyPanel";
import StatusPill from "../_components/StatusPill";

export const metadata = {
  title: "Release schedule",
};

const WEEKDAY_LABELS = {
  MONDAY: "Monday",
  TUESDAY: "Tuesday",
  WEDNESDAY: "Wednesday",
  THURSDAY: "Thursday",
  FRIDAY: "Friday",
  SATURDAY: "Saturday",
  SUNDAY: "Sunday",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function AdminSchedulePage() {
  await requireAdminPage("schedule.manage");
  const schedules = await getPrisma().releaseSchedule.findMany({
    orderBy: [{ dayOfWeek: "asc" }, { releaseTime: "asc" }],
    select: {
      id: true,
      dayOfWeek: true,
      releaseTime: true,
      timezone: true,
      nextEpisodeNumber: true,
      isActive: true,
      anime: {
        select: {
          id: true,
          title: true,
          slug: true,
          isPublished: true,
        },
      },
    },
  });

  return (
    <div className="mx-auto w-full max-w-5xl">
      <AdminPageHeader
        eyebrow="Catalog"
        title="Release schedule"
        description="Weekly release times shown on the public schedule page."
        actions={
          <Link href="/admin/schedule/new" className="btn btn-gold btn-sm">
            <Plus className="h-4 w-4" aria-hidden="true" />
            New schedule
          </Link>
        }
      />

      {schedules.length ? (
        <ol className="mt-8 divide-y divide-white/5">
          {schedules.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-wrap items-center gap-4 py-4"
            >
              <span className="w-24 shrink-0 text-xs font-semibold uppercase tracking-[0.14em] text-gold-300">
                {WEEKDAY_LABELS[entry.dayOfWeek]}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/admin/schedule/${entry.id}`}
                    className="truncate text-sm font-medium text-ink transition hover:text-gold-200"
                  >
                    {entry.anime.title}
                  </Link>
                  <StatusPill
                    label={entry.isActive ? "Active" : "Inactive"}
                    tone={entry.isActive ? "green" : "muted"}
                  />
                  {!entry.anime.isPublished ? (
                    <StatusPill label="Draft anime" tone="muted" />
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-ink-subtle">
                  {entry.releaseTime} · {entry.timezone}
                  {entry.nextEpisodeNumber
                    ? ` · next episode ${entry.nextEpisodeNumber}`
                    : ""}
                </p>
              </div>
              <Link
                href={`/admin/schedule/${entry.id}`}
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
            icon={CalendarClock}
            title="No release schedules yet"
            description="Add a weekly slot so fans know when the next episode airs."
          >
            <Link href="/admin/schedule/new" className="btn btn-gold btn-sm">
              <Plus className="h-4 w-4" aria-hidden="true" />
              New schedule
            </Link>
          </EmptyPanel>
        </div>
      )}
    </div>
  );
}
