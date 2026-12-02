"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma";
import { requireAdminAction } from "@/lib/admin/guard";
import { logAdminActivity } from "@/lib/admin/activity";
import { mediaPayloadSchema } from "@/lib/validation/admin";

export async function saveMedia({ id = null, values }) {
  let admin;
  try {
    admin = await requireAdminAction("media.manage");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  const parsed = mediaPayloadSchema.safeParse(values);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the media details.",
    };
  }

  const data = parsed.data;
  const prisma = getPrisma();

  const episode = await prisma.episode.findUnique({
    where: { id: data.episodeId },
    select: { id: true },
  });
  if (!episode) return { error: "Choose a valid episode for this source." };

  const payload = {
    episodeId: data.episodeId,
    kind: data.kind,
    quality: data.quality,
    url: data.url,
    label: data.label,
    durationSeconds: data.durationSeconds ?? null,
    isDownloadable: Boolean(data.isDownloadable),
    isPublished: Boolean(data.isPublished),
  };

  let mediaId = id;

  try {
    if (id) {
      const existing = await prisma.mediaAsset.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!existing) return { error: "That media source no longer exists." };

      await prisma.mediaAsset.update({ where: { id }, data: payload });
    } else {
      const created = await prisma.mediaAsset.create({
        data: payload,
        select: { id: true },
      });
      mediaId = created.id;
    }
  } catch (error) {
    if (error?.code === "P2002") {
      return {
        error: "This episode already has a source with that kind and quality.",
      };
    }
    console.error(
      "[admin] media save failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not save this source. Try again." };
  }

  await logAdminActivity({
    adminId: admin.id,
    action: id ? "media.updated" : "media.created",
    entityType: "MediaAsset",
    entityId: mediaId,
    metadata: {
      episodeId: data.episodeId,
      kind: data.kind,
      quality: data.quality,
    },
  });

  revalidatePath("/admin/media");
  revalidatePath("/admin/episodes");
  return { ok: true, id: mediaId };
}

export async function deleteMedia({ id }) {
  let admin;
  try {
    admin = await requireAdminAction("media.manage");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  const prisma = getPrisma();
  const media = await prisma.mediaAsset.findUnique({
    where: { id },
    select: { id: true, episodeId: true, kind: true, quality: true },
  });

  if (!media) return { error: "That media source no longer exists." };

  try {
    await prisma.mediaAsset.delete({ where: { id } });
  } catch (error) {
    console.error(
      "[admin] media delete failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not delete this source. Try again." };
  }

  await logAdminActivity({
    adminId: admin.id,
    action: "media.deleted",
    entityType: "MediaAsset",
    entityId: id,
    metadata: {
      episodeId: media.episodeId,
      kind: media.kind,
      quality: media.quality,
    },
  });

  revalidatePath("/admin/media");
  revalidatePath("/admin/episodes");
  return { ok: true };
}
