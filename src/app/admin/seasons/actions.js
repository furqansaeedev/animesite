"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma";
import { requireAdminAction } from "@/lib/admin/guard";
import { logAdminActivity } from "@/lib/admin/activity";
import { seasonPayloadSchema } from "@/lib/validation/admin";

export async function saveSeason({ id = null, values }) {
  let admin;
  try {
    admin = await requireAdminAction("seasons.manage");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  const parsed = seasonPayloadSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the season." };
  }

  const data = parsed.data;
  const prisma = getPrisma();

  const payload = {
    name: data.name,
    year: data.year,
    quarter: data.quarter,
    startsAt: data.startsAt ?? null,
    endsAt: data.endsAt ?? null,
    isCurrent: Boolean(data.isCurrent),
  };

  try {
    await prisma.$transaction(async (tx) => {
      if (payload.isCurrent) {
        await tx.season.updateMany({
          where: {
            isCurrent: true,
            ...(id ? { id: { not: id } } : {}),
          },
          data: { isCurrent: false },
        });
      }

      if (id) {
        const existing = await tx.season.findUnique({
          where: { id },
          select: { id: true },
        });
        if (!existing) throw new Error("MISSING");

        await tx.season.update({ where: { id }, data: payload });
      } else {
        const created = await tx.season.create({
          data: payload,
          select: { id: true },
        });
        id = created.id;
      }
    });
  } catch (error) {
    if (error?.message === "MISSING") {
      return { error: "That season no longer exists." };
    }
    if (error?.code === "P2002") {
      return { error: "A season already exists for that year and quarter." };
    }
    console.error(
      "[admin] season save failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not save this season. Try again." };
  }

  await logAdminActivity({
    adminId: admin.id,
    action: "season.saved",
    entityType: "Season",
    entityId: id,
    metadata: { name: data.name, year: data.year, quarter: data.quarter },
  });

  revalidatePath("/admin/seasons");
  return { ok: true, id };
}

export async function deleteSeason({ id }) {
  let admin;
  try {
    admin = await requireAdminAction("seasons.manage");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  const prisma = getPrisma();
  const season = await prisma.season.findUnique({
    where: { id },
    select: { id: true, name: true, _count: { select: { anime: true } } },
  });

  if (!season) return { error: "That season no longer exists." };

  try {
    await prisma.season.delete({ where: { id } });
  } catch (error) {
    console.error(
      "[admin] season delete failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not delete this season. Try again." };
  }

  await logAdminActivity({
    adminId: admin.id,
    action: "season.deleted",
    entityType: "Season",
    entityId: id,
    metadata: { name: season.name, animeCount: season._count.anime },
  });

  revalidatePath("/admin/seasons");
  return { ok: true };
}
