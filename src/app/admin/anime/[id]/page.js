import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, ListVideo } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import AdminPageHeader from "../../_components/AdminPageHeader";
import AnimeForm from "../_components/AnimeForm";
import DeleteAnimeButton from "../_components/DeleteAnimeButton";

export const metadata = {
  title: "Edit anime",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function EditAnimePage({ params }) {
  await requireAdminPage("anime.manage");
  const { id } = await params;
  const prisma = getPrisma();

  const [anime, genres, seasons] = await Promise.all([
    prisma.anime.findUnique({
      where: { id },
      select: {
        id: true,
        slug: true,
        title: true,
        nativeTitle: true,
        synopsis: true,
        type: true,
        status: true,
        releaseYear: true,
        studio: true,
        rating: true,
        totalEpisodes: true,
        languages: true,
        posterUrl: true,
        bannerUrl: true,
        thumbnailUrl: true,
        seoTitle: true,
        seoDescription: true,
        isFeatured: true,
        isPublished: true,
        seasonId: true,
        genres: { select: { genreId: true } },
        _count: { select: { episodes: true, watchlist: true, reviews: true } },
      },
    }),
    prisma.genre.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.season.findMany({
      orderBy: [{ year: "desc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
  ]);

  if (!anime) notFound();

  const initialValues = {
    title: anime.title,
    nativeTitle: anime.nativeTitle ?? "",
    slug: anime.slug,
    synopsis: anime.synopsis,
    type: anime.type,
    status: anime.status,
    releaseYear: anime.releaseYear,
    studio: anime.studio ?? "",
    rating: anime.rating,
    totalEpisodes: anime.totalEpisodes,
    languages: (anime.languages ?? []).join(", "),
    posterUrl: anime.posterUrl,
    bannerUrl: anime.bannerUrl ?? "",
    thumbnailUrl: anime.thumbnailUrl ?? "",
    seoTitle: anime.seoTitle ?? "",
    seoDescription: anime.seoDescription ?? "",
    isFeatured: anime.isFeatured,
    isPublished: anime.isPublished,
    seasonId: anime.seasonId ?? "",
    genreIds: anime.genres.map((entry) => entry.genreId),
  };

  return (
    <div className="mx-auto w-full max-w-4xl">
      <AdminPageHeader
        eyebrow="Catalog"
        title={anime.title}
        description={`${anime._count.episodes} episodes · ${anime._count.watchlist} watchlist saves · ${anime._count.reviews} reviews`}
        actions={
          <>
            <Link href="/admin/anime" className="btn btn-ghost btn-sm">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back
            </Link>
            <Link
              href={`/admin/episodes?animeId=${anime.id}`}
              className="btn btn-outline btn-sm"
            >
              <ListVideo className="h-3.5 w-3.5" aria-hidden="true" />
              Episodes
            </Link>
            {anime.isPublished ? (
              <Link
                href={`/anime/${anime.slug}`}
                target="_blank"
                className="btn btn-outline btn-sm"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                View live
              </Link>
            ) : null}
          </>
        }
      />

      <div className="mt-8">
        <AnimeForm
          animeId={anime.id}
          genres={genres}
          seasons={seasons}
          initialValues={initialValues}
        />
      </div>

      <section className="surface mt-6 border-red-500/15 p-6">
        <h2 className="text-sm font-semibold text-ink">Danger zone</h2>
        <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-subtle">
          Deleting removes this anime along with its episodes, media sources,
          reviews and watch history. This cannot be undone.
        </p>
        <div className="mt-4">
          <DeleteAnimeButton animeId={anime.id} title={anime.title} />
        </div>
      </section>
    </div>
  );
}
