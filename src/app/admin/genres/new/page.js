import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import AdminPageHeader from "../../_components/AdminPageHeader";
import GenreForm from "../_components/GenreForm";

export const metadata = {
  title: "New genre",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function NewGenrePage() {
  await requireAdminPage("genres.manage");

  return (
    <div className="mx-auto w-full max-w-3xl">
      <AdminPageHeader
        eyebrow="Catalog"
        title="New genre"
        actions={
          <Link href="/admin/genres" className="btn btn-ghost btn-sm">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to genres
          </Link>
        }
      />
      <div className="mt-8">
        <GenreForm
          initialValues={{ name: "", slug: "", description: "" }}
        />
      </div>
    </div>
  );
}
