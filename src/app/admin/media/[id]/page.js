import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ListVideo } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import AdminPageHeader from "../../_components/AdminPageHeader";
import ConfirmActionButton from "../../_components/ConfirmActionButton";
import MediaForm from "../_components/MediaForm";
import { deleteMedia } from "../actions";

export const metadata = {
  title: "Edit media source",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function EditMediaPage({ params }) {
  await requireAdminPage("media.manage");
  const { id } = await params;
  const prisma = getPrisma();

  const asset = await prisma.mediaAsset.findUnique({
    where: { id },
    select: {
      id: true,
      kind: true,
      quality: true,
      url: true,
      label: true,
      durationSeconds: true,
      isDownloadable: true,
      isPublished: true,
      episode: {
        select: {
          id: true,
          number: true,
          title: true,
          anime: { select: { title: true } },
        },
      },
    },
  });

  if (!asset) notFound();

  const episodes = await prisma.episode.findMany({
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

  if (!episodeOptions.some((option) => option.id === asset.episode.id)) {
    episodeOptions.unshift({
      id: asset.episode.id,
      label: `${asset.episode.anime.title} · E${asset.episode.number} — ${asset.episode.title}`,
    });
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <AdminPageHeader
        eyebrow={`${asset.episode.anime.title} · Episode ${asset.episode.number}`}
        title="Media source"
        description={`${asset.kind} · ${asset.quality} source for “${asset.episode.title}”.`}
        actions={
          <>
            <Link href="/admin/media" className="btn btn-ghost btn-sm">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back
            </Link>
            <Link
              href={`/admin/episodes/${asset.episode.id}`}
              className="btn btn-outline btn-sm"
            >
              <ListVideo className="h-3.5 w-3.5" aria-hidden="true" />
              Episode
            </Link>
          </>
        }
      />

      <div className="mt-8">
        <MediaForm
          mediaId={asset.id}
          episodeOptions={episodeOptions}
          initialValues={{
            episodeId: asset.episode.id,
            kind: asset.kind,
            quality: asset.quality,
            url: asset.url,
            label: asset.label ?? "",
            durationSeconds: asset.durationSeconds,
            isDownloadable: asset.isDownloadable,
            isPublished: asset.isPublished,
          }}
        />
      </div>

      <section className="surface mt-6 border-red-500/15 p-6">
        <h2 className="text-sm font-semibold text-ink">Danger zone</h2>
        <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-subtle">
          Removing this source makes the episode unplayable at this quality if
          no other published source exists.
        </p>
        <div className="mt-4">
          <ConfirmActionButton
            action={deleteMedia}
            payload={{ id: asset.id }}
            label="Delete source"
            confirmLabel="Confirm delete"
            successMessage="Media source deleted."
            redirectTo="/admin/media"
          />
        </div>
      </section>
    </div>
  );
}
