"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma";
import { requireAdminAction } from "@/lib/admin/guard";
import { logAdminActivity } from "@/lib/admin/activity";
import { animePayloadSchema } from "@/lib/validation/admin";

function slugify(value) {
  const slug = value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
  return slug || "anime";
}

async function uniqueSlug(prisma, base, excludeId) {
  let slug = base;
  let suffix = 1;

  while (
    await prisma.anime.findFirst({
      where: { slug, ...(excludeId ? { id: { not: excludeId } } : {}) },
      select: { id: true },
    })
  ) {
    suffix += 1;
    slug = `${base}-${suffix}`.slice(0, 90);
  }

  return slug;
}

export async function saveAnime({ id = null, values }) {
  let admin;
  try {
    admin = await requireAdminAction("anime.manage");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  const parsed = animePayloadSchema.safeParse(values);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the anime details.",
    };
  }

  const data = parsed.data;
  const prisma = getPrisma();
  const slug = await uniqueSlug(
    prisma,
    data.slug ?? slugify(data.title),
    id,
  );
  const genreIds = [...new Set(data.genreIds ?? [])];

  const payload = {
    title: data.title,
    nativeTitle: data.nativeTitle,
    slug,
    synopsis: data.synopsis,
    type: data.type,
    status: data.status,
    releaseYear: data.releaseYear ?? null,
    studio: data.studio,
    rating: data.rating ?? null,
    totalEpisodes: data.totalEpisodes ?? null,
    languages: data.languages ?? [],
    posterUrl: data.posterUrl,
    bannerUrl: data.bannerUrl,
    thumbnailUrl: data.thumbnailUrl,
    seoTitle: data.seoTitle,
    seoDescription: data.seoDescription,
    isFeatured: Boolean(data.isFeatured),
    isPublished: Boolean(data.isPublished),
    seasonId: data.seasonId,
  };

  try {
    if (id) {
      const existing = await prisma.anime.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!existing) return { error: "That anime no longer exists." };

      await prisma.$transaction([
        prisma.animeGenre.deleteMany({ where: { animeId: id } }),
        prisma.anime.update({
          where: { id },
          data: {
            ...payload,
            genres: { create: genreIds.map((genreId) => ({ genreId })) },
          },
        }),
      ]);

      await logAdminActivity({
        adminId: admin.id,
        action: "anime.updated",
        entityType: "Anime",
        entityId: id,
        metadata: { title: data.title, published: payload.isPublished },
      });
      revalidatePath("/admin/anime");
      return { ok: true, id };
    }

    const created = await prisma.anime.create({
      data: {
        ...payload,
        genres: { create: genreIds.map((genreId) => ({ genreId })) },
      },
      select: { id: true },
    });

    await logAdminActivity({
      adminId: admin.id,
      action: "anime.created",
      entityType: "Anime",
      entityId: created.id,
      metadata: { title: data.title, published: payload.isPublished },
    });
    revalidatePath("/admin/anime");
    return { ok: true, id: created.id };
  } catch (error) {
    console.error(
      "[admin] anime save failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return {
      error:
        "Could not save this anime. Check that the season and genres are valid.",
    };
  }
}

export async function deleteAnime({ id }) {
  let admin;
  try {
    admin = await requireAdminAction("anime.manage");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  const prisma = getPrisma();
  const anime = await prisma.anime.findUnique({
    where: { id },
    select: { id: true, title: true },
  });

  if (!anime) return { error: "That anime no longer exists." };

  try {
    await prisma.anime.delete({ where: { id } });
  } catch (error) {
    console.error(
      "[admin] anime delete failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not delete this anime. Try again." };
  }

  await logAdminActivity({
    adminId: admin.id,
    action: "anime.deleted",
    entityType: "Anime",
    entityId: id,
    metadata: { title: anime.title },
  });
  revalidatePath("/admin/anime");
  return { ok: true };
}
