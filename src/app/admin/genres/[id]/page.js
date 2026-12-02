import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import AdminPageHeader from "../../_components/AdminPageHeader";
import ConfirmActionButton from "../../_components/ConfirmActionButton";
import GenreForm from "../_components/GenreForm";
import { deleteGenre } from "../actions";

export const metadata = {
  title: "Edit genre",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function EditGenrePage({ params }) {
  await requireAdminPage("genres.manage");
  const { id } = await params;
  const genre = await getPrisma().genre.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      _count: { select: { anime: true } },
    },
  });

  if (!genre) notFound();

  return (
    <div className="mx-auto w-full max-w-3xl">
      <AdminPageHeader
        eyebrow={`${genre._count.anime} linked title${genre._count.anime === 1 ? "" : "s"}`}
        title={genre.name}
        actions={
          <Link href="/admin/genres" className="btn btn-ghost btn-sm">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back
          </Link>
        }
      />
      <div className="mt-8">
        <GenreForm
          genreId={genre.id}
          initialValues={{
            name: genre.name,
            slug: genre.slug,
            description: genre.description ?? "",
          }}
        />
      </div>

      <section className="surface mt-6 border-red-500/15 p-6">
        <h2 className="text-sm font-semibold text-ink">Danger zone</h2>
        <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-subtle">
          Deleting removes this genre from {genre._count.anime} linked title
          {genre._count.anime === 1 ? "" : "s"}. The titles themselves are kept.
        </p>
        <div className="mt-4">
          <ConfirmActionButton
            action={deleteGenre}
            payload={{ id: genre.id }}
            label="Delete genre"
            confirmLabel="Confirm delete"
            successMessage="Genre deleted."
            redirectTo="/admin/genres"
          />
        </div>
      </section>
    </div>
  );
}
