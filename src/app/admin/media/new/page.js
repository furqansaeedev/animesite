import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import AdminPageHeader from "../../_components/AdminPageHeader";
import MediaForm from "../_components/MediaForm";

export const metadata = {
  title: "New media source",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function NewMediaPage({ searchParams }) {
  await requireAdminPage("media.manage");
  const params = await searchParams;
  const episodeId =
    typeof params?.episodeId === "string" ? params.episodeId : "";

  const episodes = await getPrisma().episode.findMany({
    orderBy: [{ anime: { title: "asc" } }, { number: "asc" }],
    take: 500,
    select: {
      id: true,
      number: true,
      title: true,
      anime: { select: { title: true } },
    },
  });

  const episodeOptions = episodes.map((episode) => ({
    id: episode.id,
    label: `${episode.anime.title} · E${episode.number} — ${episode.title}`,
  }));

  return (
    <div className="mx-auto w-full max-w-3xl">
      <AdminPageHeader
        eyebrow="Catalog"
        title="New media source"
        description="Attach a playable MP4, HLS playlist or authorized embed to an episode."
        actions={
          <Link href="/admin/media" className="btn btn-ghost btn-sm">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to media
          </Link>
        }
      />

      <div className="mt-8">
        <MediaForm
          episodeOptions={episodeOptions}
          initialValues={{
            episodeId: episodeId || "",
            kind: "MP4",
            quality: "Q720",
            url: "",
            label: "",
            durationSeconds: null,
            isDownloadable: false,
            isPublished: false,
          }}
        />
      </div>
    </div>
  );
}
