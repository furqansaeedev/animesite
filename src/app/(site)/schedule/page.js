import { Suspense } from "react";
import { connection } from "next/server";
import { CalendarDays } from "lucide-react";
import { PageSkeleton } from "../_components/catalog/Skeletons";
import ScheduleBoard from "../_components/schedule/ScheduleBoard";
import { getScheduleBoard } from "@/lib/catalog";
import { getPrisma } from "@/lib/prisma";

export const metadata = {
  title: "Release Schedule",
  description:
    "Ongoing anime airing now and upcoming titles on the way — release slots, countdowns and languages from the AIME catalog.",
};

async function ScheduleContent() {
  await connection();
  const { ongoing, upcoming } = await getScheduleBoard(getPrisma());

  return <ScheduleBoard ongoing={ongoing} upcoming={upcoming} />;
}

export default function SchedulePage() {
  return (
    <div className="shell py-12 lg:py-16">
      <header className="max-w-3xl animate-fade-up">
        <p className="eyebrow">
          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
          Schedule
        </p>
        <h1 className="page-title mt-4">Ongoing &amp; upcoming</h1>
        <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
          What is airing right now and what is next. Every card comes straight
          from the catalog — weekly release slots for ongoing titles and
          release windows for announced anime.
        </p>
      </header>

      <Suspense fallback={<PageSkeleton />}>
        <ScheduleContent />
      </Suspense>
    </div>
  );
}
