"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma";
import { requireAdminAction } from "@/lib/admin/guard";
import { logAdminActivity } from "@/lib/admin/activity";
import { schedulePayloadSchema } from "@/lib/validation/admin";

export async function saveSchedule({ id = null, values }) {
  let admin;
  try {
    admin = await requireAdminAction("schedule.manage");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  const parsed = schedulePayloadSchema.safeParse(values);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the schedule details.",
    };
  }

  const data = parsed.data;
  const prisma = getPrisma();

  const anime = await prisma.anime.findUnique({
    where: { id: data.animeId },
    select: { id: true, title: true },
  });
  if (!anime) return { error: "Choose a valid anime for this schedule." };

  const payload = {
    animeId: data.animeId,
    dayOfWeek: data.dayOfWeek,
    releaseTime: data.releaseTime,
    timezone: data.timezone || "UTC",
    nextEpisodeNumber: data.nextEpisodeNumber ?? null,
    isActive: Boolean(data.isActive),
  };

  let scheduleId = id;

  try {
    if (id) {
      const existing = await prisma.releaseSchedule.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!existing) return { error: "That schedule no longer exists." };

      await prisma.releaseSchedule.update({ where: { id }, data: payload });
    } else {
      const created = await prisma.releaseSchedule.create({
        data: payload,
        select: { id: true },
      });
      scheduleId = created.id;
    }
  } catch (error) {
    if (error?.code === "P2002") {
      return {
        error: `${anime.title} already has a release schedule. Edit the existing entry instead.`,
      };
    }
    console.error(
      "[admin] schedule save failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not save this schedule. Try again." };
  }

  await logAdminActivity({
    adminId: admin.id,
    action: id ? "schedule.updated" : "schedule.created",
    entityType: "ReleaseSchedule",
    entityId: scheduleId,
    metadata: {
      animeId: data.animeId,
      dayOfWeek: data.dayOfWeek,
      releaseTime: data.releaseTime,
      active: payload.isActive,
    },
  });

  revalidatePath("/admin/schedule");
  return { ok: true, id: scheduleId };
}

export async function deleteSchedule({ id }) {
  let admin;
  try {
    admin = await requireAdminAction("schedule.manage");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  const prisma = getPrisma();
  const schedule = await prisma.releaseSchedule.findUnique({
    where: { id },
    select: { id: true, animeId: true, anime: { select: { title: true } } },
  });

  if (!schedule) return { error: "That schedule no longer exists." };

  try {
    await prisma.releaseSchedule.delete({ where: { id } });
  } catch (error) {
    console.error(
      "[admin] schedule delete failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not delete this schedule. Try again." };
  }

  await logAdminActivity({
    adminId: admin.id,
    action: "schedule.deleted",
    entityType: "ReleaseSchedule",
    entityId: id,
    metadata: {
      animeId: schedule.animeId,
      animeTitle: schedule.anime?.title,
    },
  });

  revalidatePath("/admin/schedule");
  return { ok: true };
}
