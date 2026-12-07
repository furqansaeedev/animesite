import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import AdminPageHeader from "../../_components/AdminPageHeader";
import EpisodeForm from "../_components/EpisodeForm";

export const metadata = {
  title: "New episode",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function NewEpisodePage({ searchParams }) {
  await requireAdminPage("episodes.manage");
  const params = await searchParams;
  const animeId = typeof params?.animeId === "string" ? params.animeId : "";

  const prisma = getPrisma();
  const animeOptions = await prisma.anime.findMany({
    orderBy: { title: "asc" },
    select: { id: true, title: true },
  });

  let nextNumber = 1;
  if (animeId) {
    const last = await prisma.episode.findFirst({
      where: { animeId },
      orderBy: { number: "desc" },
      select: { number: true },
    });
    if (last) nextNumber = last.number + 1;
  }

  return (
    <div className="mx-auto w-full max-w-4xl">
      <AdminPageHeader
        eyebrow="Catalog"
        title="New episode"
        description="Add an episode and paste its video source URL."
        actions={
          <Link href="/admin/episodes" className="btn btn-ghost btn-sm">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to episodes
          </Link>
        }
      />

      <div className="mt-8">
        <EpisodeForm
          animeOptions={animeOptions}
          initialValues={{
            animeId: animeId || "",
            number: nextNumber,
            title: "",
            synopsis: "",
            thumbnailUrl: "",
            durationSeconds: null,
            airDate: "",
            airTime: "",
            isPublished: false,
            sourceUrl: "",
            sourceKind: "MP4",
            sourceQuality: "Q720",
            sourceLabel: "",
          }}
        />
      </div>
    </div>
  );
}
