import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clapperboard, ExternalLink } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import AdminPageHeader from "../../_components/AdminPageHeader";
import ConfirmActionButton from "../../_components/ConfirmActionButton";
import EpisodeForm from "../_components/EpisodeForm";
import { deleteEpisode } from "../actions";

export const metadata = {
  title: "Edit episode",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function EditEpisodePage({ params }) {
  await requireAdminPage("episodes.manage");
  const { id } = await params;
  const prisma = getPrisma();

  const [episode, animeOptions] = await Promise.all([
    prisma.episode.findUnique({
      where: { id },
      select: {
        id: true,
        number: true,
        title: true,
        synopsis: true,
        thumbnailUrl: true,
        durationSeconds: true,
        airDate: true,
        isPublished: true,
        animeId: true,
        anime: { select: { title: true, slug: true } },
        mediaAssets: {
          orderBy: [{ kind: "asc" }, { quality: "asc" }],
          select: {
            id: true,
            kind: true,
            quality: true,
            url: true,
            isPublished: true,
          },
        },
      },
    }),
    prisma.anime.findMany({
      orderBy: { title: "asc" },
      select: { id: true, title: true },
    }),
  ]);

  if (!episode) notFound();

  const initialValues = {
    animeId: episode.animeId,
    number: episode.number,
    title: episode.title,
    synopsis: episode.synopsis ?? "",
    thumbnailUrl: episode.thumbnailUrl ?? "",
    durationSeconds: episode.durationSeconds,
    airDate: episode.airDate
      ? episode.airDate.toISOString().slice(0, 10)
      : "",
    airTime: episode.airDate
      ? episode.airDate.toISOString().slice(11, 16)
      : "",
    isPublished: episode.isPublished,
    sourceUrl: "",
    sourceKind: "MP4",
    sourceQuality: "Q720",
    sourceLabel: "",
  };

  return (
    <div className="mx-auto w-full max-w-4xl">
      <AdminPageHeader
        eyebrow={`${episode.anime.title} · Episode ${episode.number}`}
        title={episode.title}
        description="Episode metadata, publishing state and attached video sources."
        actions={
          <>
            <Link href="/admin/episodes" className="btn btn-ghost btn-sm">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back
            </Link>
            <Link
              href={`/admin/anime/${episode.animeId}`}
              className="btn btn-outline btn-sm"
            >
              <Clapperboard className="h-3.5 w-3.5" aria-hidden="true" />
              Anime
            </Link>
            {episode.isPublished ? (
              <Link
                href={`/watch/${episode.anime.slug}?ep=${episode.number}`}
                target="_blank"
                className="btn btn-outline btn-sm"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Watch
              </Link>
            ) : null}
          </>
        }
      />

      <div className="mt-8">
        <EpisodeForm
          episodeId={episode.id}
          animeOptions={animeOptions}
          initialValues={initialValues}
          mediaAssets={episode.mediaAssets}
        />
      </div>

      <section className="surface mt-6 border-red-500/15 p-6">
        <h2 className="text-sm font-semibold text-ink">Danger zone</h2>
        <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-subtle">
          Deleting removes this episode, its media sources, playback progress
          and watch history entries.
        </p>
        <div className="mt-4">
          <ConfirmActionButton
            action={deleteEpisode}
            payload={{ id: episode.id }}
            label="Delete episode"
            confirmLabel="Confirm delete"
            successMessage="Episode deleted."
            redirectTo="/admin/episodes"
            description="Watch progress for this episode is removed too."
          />
        </div>
      </section>
    </div>
  );
}
