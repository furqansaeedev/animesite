import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import AdminPageHeader from "../../_components/AdminPageHeader";
import AnimeForm from "../_components/AnimeForm";

export const metadata = {
  title: "New anime",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function NewAnimePage() {
  await requireAdminPage("anime.manage");
  const prisma = getPrisma();

  const [genres, seasons] = await Promise.all([
    prisma.genre.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.season.findMany({
      orderBy: [{ year: "desc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
  ]);

  return (
    <div className="mx-auto w-full max-w-4xl">
      <AdminPageHeader
        eyebrow="Catalog"
        title="New anime"
        description="Add a title to the catalog. You can save it as a draft first."
        actions={
          <Link href="/admin/anime" className="btn btn-ghost btn-sm">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to anime
          </Link>
        }
      />

      <div className="mt-8">
        <AnimeForm
          genres={genres}
          seasons={seasons}
          initialValues={{
            title: "",
            nativeTitle: "",
            slug: "",
            synopsis: "",
            type: "TV",
            status: "ONGOING",
            releaseYear: null,
            studio: "",
            rating: null,
            totalEpisodes: null,
            languages: "",
            posterUrl: "",
            bannerUrl: "",
            thumbnailUrl: "",
            seoTitle: "",
            seoDescription: "",
            isFeatured: false,
            isPublished: false,
            seasonId: "",
            genreIds: [],
          }}
        />
      </div>
    </div>
  );
}
