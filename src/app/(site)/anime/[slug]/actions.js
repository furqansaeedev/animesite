"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/getCurrentUser";
import { getPrisma } from "@/lib/prisma";
import { guardAction } from "@/lib/arcjet";

const reviewSchema = z.object({
  animeId: z.string().min(1),
  slug: z.string().min(1).max(200),
  rating: z
    .number({ message: "Choose a rating." })
    .int("Choose a rating.")
    .min(1, "Choose a rating.")
    .max(10, "Choose a rating."),
  body: z
    .string()
    .trim()
    .min(20, "Write at least 20 characters.")
    .max(2000, "Keep your review under 2,000 characters."),
});

export async function submitReview(input) {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Sign in to review this anime." };
  }

  const limited = await guardAction("review");
  if (limited) return limited;

  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Check your review and try again.",
    };
  }

  const { animeId, slug, rating, body } = parsed.data;
  const prisma = getPrisma();

  const anime = await prisma.anime.findFirst({
    where: { id: animeId, slug, isPublished: true },
    select: { id: true },
  });
  if (!anime) {
    return { error: "That anime is no longer available." };
  }

  // Every submission (new or edited) goes back through moderation.
  await prisma.review.upsert({
    where: { userId_animeId: { userId: user.id, animeId } },
    create: { userId: user.id, animeId, rating, body, status: "PENDING" },
    update: {
      rating,
      body,
      status: "PENDING",
      moderatedById: null,
      moderatedAt: null,
    },
  });

  revalidatePath(`/anime/${slug}`);
  return { ok: true };
}
