import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import AdminPageHeader from "../../_components/AdminPageHeader";
import SeasonForm from "../_components/SeasonForm";

export const metadata = {
  title: "New season",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function NewSeasonPage() {
  await requireAdminPage("seasons.manage");
  const currentYear = new Date().getFullYear();

  return (
    <div className="mx-auto w-full max-w-3xl">
      <AdminPageHeader
        eyebrow="Catalog"
        title="New season"
        actions={
          <Link href="/admin/seasons" className="btn btn-ghost btn-sm">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to seasons
          </Link>
        }
      />
      <div className="mt-8">
        <SeasonForm
          initialValues={{
            name: `Winter ${currentYear}`,
            year: currentYear,
            quarter: "WINTER",
            startsAt: "",
            endsAt: "",
            isCurrent: false,
          }}
        />
      </div>
    </div>
  );
}
