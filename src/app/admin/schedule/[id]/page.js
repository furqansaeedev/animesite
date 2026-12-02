import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clapperboard } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import AdminPageHeader from "../../_components/AdminPageHeader";
import ConfirmActionButton from "../../_components/ConfirmActionButton";
import ScheduleForm from "../_components/ScheduleForm";
import { deleteSchedule } from "../actions";

export const metadata = {
  title: "Edit release schedule",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function EditSchedulePage({ params }) {
  await requireAdminPage("schedule.manage");
  const { id } = await params;
  const prisma = getPrisma();

  const [schedule, animeOptions] = await Promise.all([
    prisma.releaseSchedule.findUnique({
      where: { id },
      select: {
        id: true,
        animeId: true,
        dayOfWeek: true,
        releaseTime: true,
        timezone: true,
        nextEpisodeNumber: true,
        isActive: true,
        anime: { select: { title: true } },
      },
    }),
    prisma.anime.findMany({
      orderBy: { title: "asc" },
      select: { id: true, title: true },
    }),
  ]);

  if (!schedule) notFound();

  return (
    <div className="mx-auto w-full max-w-3xl">
      <AdminPageHeader
        eyebrow={schedule.anime.title}
        title="Release schedule"
        actions={
          <>
            <Link href="/admin/schedule" className="btn btn-ghost btn-sm">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back
            </Link>
            <Link
              href={`/admin/anime/${schedule.animeId}`}
              className="btn btn-outline btn-sm"
            >
              <Clapperboard className="h-3.5 w-3.5" aria-hidden="true" />
              Anime
            </Link>
          </>
        }
      />
      <div className="mt-8">
        <ScheduleForm
          scheduleId={schedule.id}
          animeOptions={animeOptions}
          initialValues={{
            animeId: schedule.animeId,
            dayOfWeek: schedule.dayOfWeek,
            releaseTime: schedule.releaseTime,
            timezone: schedule.timezone,
            nextEpisodeNumber: schedule.nextEpisodeNumber,
            isActive: schedule.isActive,
          }}
        />
      </div>

      <section className="surface mt-6 border-red-500/15 p-6">
        <h2 className="text-sm font-semibold text-ink">Danger zone</h2>
        <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-subtle">
          Removing the schedule takes this title off the public weekly schedule.
        </p>
        <div className="mt-4">
          <ConfirmActionButton
            action={deleteSchedule}
            payload={{ id: schedule.id }}
            label="Delete schedule"
            confirmLabel="Confirm delete"
            successMessage="Schedule deleted."
            redirectTo="/admin/schedule"
          />
        </div>
      </section>
    </div>
  );
}
