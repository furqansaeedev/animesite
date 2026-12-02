import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import AdminPageHeader from "../../_components/AdminPageHeader";
import ConfirmActionButton from "../../_components/ConfirmActionButton";
import SeasonForm from "../_components/SeasonForm";
import { deleteSeason } from "../actions";

export const metadata = {
  title: "Edit season",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function EditSeasonPage({ params }) {
  await requireAdminPage("seasons.manage");
  const { id } = await params;
  const season = await getPrisma().season.findUnique({
    where: { id },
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

  if (!season) notFound();

  return (
    <div className="mx-auto w-full max-w-3xl">
      <AdminPageHeader
        eyebrow={`${season._count.anime} title${season._count.anime === 1 ? "" : "s"}`}
        title={season.name}
        actions={
          <Link href="/admin/seasons" className="btn btn-ghost btn-sm">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back
          </Link>
        }
      />
      <div className="mt-8">
        <SeasonForm
          seasonId={season.id}
          initialValues={{
            name: season.name,
            year: season.year,
            quarter: season.quarter,
            startsAt: season.startsAt
              ? season.startsAt.toISOString().slice(0, 10)
              : "",
            endsAt: season.endsAt
              ? season.endsAt.toISOString().slice(0, 10)
              : "",
            isCurrent: season.isCurrent,
          }}
        />
      </div>

      <section className="surface mt-6 border-red-500/15 p-6">
        <h2 className="text-sm font-semibold text-ink">Danger zone</h2>
        <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-subtle">
          Deleting this season clears it from {season._count.anime} linked
          title{season._count.anime === 1 ? "" : "s"}. Titles stay in the
          catalog.
        </p>
        <div className="mt-4">
          <ConfirmActionButton
            action={deleteSeason}
            payload={{ id: season.id }}
            label="Delete season"
            confirmLabel="Confirm delete"
            successMessage="Season deleted."
            redirectTo="/admin/seasons"
          />
        </div>
      </section>
    </div>
  );
}
