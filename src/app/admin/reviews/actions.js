"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma";
import { requireAdminAction } from "@/lib/admin/guard";
import { logAdminActivity } from "@/lib/admin/activity";

export async function decideReview({ id, status }) {
  let admin;
  try {
    admin = await requireAdminAction("reviews.moderate");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  if (status !== "APPROVED" && status !== "REJECTED") {
    return { error: "Choose approve or reject." };
  }

  const prisma = getPrisma();
  const review = await prisma.review.findUnique({
    where: { id },
    select: { id: true, animeId: true },
  });

  if (!review) return { error: "That review no longer exists." };

  try {
    await prisma.review.update({
      where: { id },
      data: {
        status,
        moderatedById: admin.id,
        moderatedAt: new Date(),
      },
    });
  } catch (error) {
    console.error(
      "[admin] review decision failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not update this review. Try again." };
  }

  await logAdminActivity({
    adminId: admin.id,
    action: status === "APPROVED" ? "review.approved" : "review.rejected",
    entityType: "Review",
    entityId: id,
    metadata: { animeId: review.animeId },
  });

  revalidatePath("/admin/reviews");
  return { ok: true };
}

export async function deleteReview({ id }) {
  let admin;
  try {
    admin = await requireAdminAction("reviews.moderate");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  const prisma = getPrisma();
  const review = await prisma.review.findUnique({
    where: { id },
    select: { id: true, animeId: true, userId: true },
  });

  if (!review) return { error: "That review no longer exists." };

  try {
    await prisma.review.delete({ where: { id } });
  } catch (error) {
    console.error(
      "[admin] review delete failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not delete this review. Try again." };
  }

  await logAdminActivity({
    adminId: admin.id,
    action: "review.deleted",
    entityType: "Review",
    entityId: id,
    metadata: { animeId: review.animeId, userId: review.userId },
  });

  revalidatePath("/admin/reviews");
  return { ok: true };
}
