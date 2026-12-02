import { getPrisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/getCurrentUser";
import { guardRequest } from "@/lib/arcjet";
import { jsonError, jsonOk, withRouteHandler } from "@/lib/api-response";
import { progressPayloadSchema } from "@/lib/validation/catalog";

export const POST = withRouteHandler(async (request) => {
  const gate = await guardRequest(request);
  if (gate) return gate;

  const user = await getCurrentUser();
  if (!user) {
    return jsonError(
      "Sign in to save your watch progress.",
      401,
      "UNAUTHORIZED",
    );
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    payload = null;
  }

  const parsed = progressPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    return jsonError("Invalid playback update.", 422, "VALIDATION_ERROR");
  }

  const prisma = getPrisma();
  const episode = await prisma.episode.findFirst({
    where: {
      id: parsed.data.episodeId,
      isPublished: true,
      anime: { isPublished: true },
    },
    select: { id: true, durationSeconds: true },
  });

  if (!episode) {
    return jsonError("That episode could not be found.", 404, "NOT_FOUND");
  }

  const duration =
    parsed.data.durationSeconds ?? episode.durationSeconds ?? null;
  const completed = parsed.data.completed === true;

  await prisma.$transaction([
    prisma.playbackProgress.upsert({
      where: {
        userId_episodeId: { userId: user.id, episodeId: episode.id },
      },
      update: {
        positionSeconds: parsed.data.positionSeconds,
        durationSeconds: duration,
        completed,
      },
      create: {
        userId: user.id,
        episodeId: episode.id,
        positionSeconds: parsed.data.positionSeconds,
        durationSeconds: duration,
        completed,
      },
    }),
    prisma.watchHistory.upsert({
      where: {
        userId_episodeId: { userId: user.id, episodeId: episode.id },
      },
      update: { watchedAt: new Date() },
      create: { userId: user.id, episodeId: episode.id },
    }),
  ]);

  return jsonOk({ saved: true });
});
