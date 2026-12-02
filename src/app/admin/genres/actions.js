"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma";
import { requireAdminAction } from "@/lib/admin/guard";
import { logAdminActivity } from "@/lib/admin/activity";
import { genrePayloadSchema } from "@/lib/validation/admin";

function slugify(value) {
  const slug = value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
  return slug || "genre";
}

async function uniqueSlug(prisma, base, excludeId) {
  let slug = base;
  let suffix = 1;

  while (
    await prisma.genre.findFirst({
      where: { slug, ...(excludeId ? { id: { not: excludeId } } : {}) },
      select: { id: true },
    })
  ) {
    suffix += 1;
    slug = `${base}-${suffix}`.slice(0, 70);
  }

  return slug;
}

export async function saveGenre({ id = null, values }) {
  let admin;
  try {
    admin = await requireAdminAction("genres.manage");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  const parsed = genrePayloadSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the genre." };
  }

  const data = parsed.data;
  const prisma = getPrisma();
  const slug = await uniqueSlug(prisma, data.slug ?? slugify(data.name), id);

  try {
    if (id) {
      const existing = await prisma.genre.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!existing) return { error: "That genre no longer exists." };

      await prisma.genre.update({
        where: { id },
        data: { name: data.name, slug, description: data.description },
      });
    } else {
      const created = await prisma.genre.create({
        data: { name: data.name, slug, description: data.description },
        select: { id: true },
      });
      id = created.id;
    }
  } catch (error) {
    if (error?.code === "P2002") {
      return { error: "A genre with that name already exists." };
    }
    console.error(
      "[admin] genre save failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not save this genre. Try again." };
  }

  await logAdminActivity({
    adminId: admin.id,
    action: "genre.saved",
    entityType: "Genre",
    entityId: id,
    metadata: { name: data.name },
  });

  revalidatePath("/admin/genres");
  return { ok: true, id };
}

export async function deleteGenre({ id }) {
  let admin;
  try {
    admin = await requireAdminAction("genres.manage");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  const prisma = getPrisma();
  const genre = await prisma.genre.findUnique({
    where: { id },
    select: { id: true, name: true, _count: { select: { anime: true } } },
  });

  if (!genre) return { error: "That genre no longer exists." };

  try {
    await prisma.genre.delete({ where: { id } });
  } catch (error) {
    console.error(
      "[admin] genre delete failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not delete this genre. Try again." };
  }

  await logAdminActivity({
    adminId: admin.id,
    action: "genre.deleted",
    entityType: "Genre",
    entityId: id,
    metadata: { name: genre.name, animeCount: genre._count.anime },
  });

  revalidatePath("/admin/genres");
  return { ok: true };
}
