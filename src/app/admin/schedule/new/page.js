import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import AdminPageHeader from "../../_components/AdminPageHeader";
import ScheduleForm from "../_components/ScheduleForm";

export const metadata = {
  title: "New release schedule",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function NewSchedulePage() {
  await requireAdminPage("schedule.manage");
  const animeOptions = await getPrisma().anime.findMany({
    orderBy: { title: "asc" },
    select: { id: true, title: true },
  });

  return (
    <div className="mx-auto w-full max-w-3xl">
      <AdminPageHeader
        eyebrow="Catalog"
        title="New release schedule"
        actions={
          <Link href="/admin/schedule" className="btn btn-ghost btn-sm">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to schedule
          </Link>
        }
      />
      <div className="mt-8">
        <ScheduleForm
          animeOptions={animeOptions}
          initialValues={{
            animeId: "",
            dayOfWeek: "MONDAY",
            releaseTime: "18:00",
            timezone: "UTC",
            nextEpisodeNumber: null,
            isActive: true,
          }}
        />
      </div>
    </div>
  );
}
