"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma";
import { requireAdminAction } from "@/lib/admin/guard";
import { logAdminActivity } from "@/lib/admin/activity";
import { episodePayloadSchema } from "@/lib/validation/admin";

// Air dates are stored as UTC; the form captures a date and an optional time.
function combineAirDate(date, time) {
  if (!date) return null;
  if (!time) return date;
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      hours,
      minutes,
    ),
  );
}

export async function saveEpisode({ id = null, values }) {
  let admin;
  try {
    admin = await requireAdminAction("episodes.manage");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  const parsed = episodePayloadSchema.safeParse(values);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the episode details.",
    };
  }

  const data = parsed.data;
  const prisma = getPrisma();

  const anime = await prisma.anime.findUnique({
    where: { id: data.animeId },
    select: { id: true, title: true },
  });
  if (!anime) return { error: "Choose a valid anime for this episode." };

  const payload = {
    animeId: data.animeId,
    number: data.number,
    title: data.title,
    synopsis: data.synopsis,
    thumbnailUrl: data.thumbnailUrl,
    durationSeconds: data.durationSeconds ?? null,
    airDate: combineAirDate(data.airDate, data.airTime),
    isPublished: Boolean(data.isPublished),
  };

  let episodeId = id;

  try {
    if (id) {
      const existing = await prisma.episode.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!existing) return { error: "That episode no longer exists." };

      await prisma.episode.update({ where: { id }, data: payload });
    } else {
      const created = await prisma.episode.create({
        data: payload,
        select: { id: true },
      });
      episodeId = created.id;
    }
  } catch (error) {
    if (error?.code === "P2002") {
      return {
        error: `Episode ${data.number} already exists for ${anime.title}.`,
      };
    }
    console.error(
      "[admin] episode save failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not save this episode. Try again." };
  }

  if (data.sourceUrl) {
    const kind = data.sourceKind ?? "MP4";
    const quality = data.sourceQuality ?? "UNKNOWN";

    try {
      await prisma.mediaAsset.upsert({
        where: {
          episodeId_kind_quality: { episodeId, kind, quality },
        },
        update: {
          url: data.sourceUrl,
          label: data.sourceLabel,
          isPublished: true,
          durationSeconds: data.durationSeconds ?? null,
        },
        create: {
          episodeId,
          kind,
          quality,
          url: data.sourceUrl,
          label: data.sourceLabel,
          isPublished: true,
          durationSeconds: data.durationSeconds ?? null,
        },
      });
    } catch (error) {
      console.error(
        "[admin] episode source save failed:",
        error instanceof Error ? error.message : "unknown error",
      );
    }
  }

  await logAdminActivity({
    adminId: admin.id,
    action: id ? "episode.updated" : "episode.created",
    entityType: "Episode",
    entityId: episodeId,
    metadata: {
      animeId: data.animeId,
      number: data.number,
      published: payload.isPublished,
    },
  });

  revalidatePath("/admin/episodes");
  revalidatePath("/admin/media");
  return { ok: true, id: episodeId };
}

export async function deleteEpisode({ id }) {
  let admin;
  try {
    admin = await requireAdminAction("episodes.manage");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  const prisma = getPrisma();
  const episode = await prisma.episode.findUnique({
    where: { id },
    select: {
      id: true,
      number: true,
      animeId: true,
      anime: { select: { title: true } },
    },
  });

  if (!episode) return { error: "That episode no longer exists." };

  try {
    await prisma.episode.delete({ where: { id } });
  } catch (error) {
    console.error(
      "[admin] episode delete failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not delete this episode. Try again." };
  }

  await logAdminActivity({
    adminId: admin.id,
    action: "episode.deleted",
    entityType: "Episode",
    entityId: id,
    metadata: {
      animeId: episode.animeId,
      number: episode.number,
      animeTitle: episode.anime?.title,
    },
  });

  revalidatePath("/admin/episodes");
  revalidatePath("/admin/media");
  return { ok: true };
}
