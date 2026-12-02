import { getPrisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/getCurrentUser";
import { guardRequest } from "@/lib/arcjet";
import {
  jsonCreated,
  jsonError,
  jsonOk,
  withRouteHandler,
} from "@/lib/api-response";
import { watchlistPayloadSchema } from "@/lib/validation/catalog";

async function resolveRequest(request) {
  const gate = await guardRequest(request);
  if (gate) return { response: gate };

  const user = await getCurrentUser();
  if (!user) {
    return {
      response: jsonError(
        "Sign in to manage your watchlist.",
        401,
        "UNAUTHORIZED",
      ),
    };
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    payload = null;
  }

  const parsed = watchlistPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      response: jsonError(
        "Choose a valid anime to save.",
        422,
        "VALIDATION_ERROR",
      ),
    };
  }

  const prisma = getPrisma();
  const anime = await prisma.anime.findFirst({
    where: { id: parsed.data.animeId, isPublished: true },
    select: { id: true },
  });

  if (!anime) {
    return {
      response: jsonError("That anime could not be found.", 404, "NOT_FOUND"),
    };
  }

  return { user, prisma, anime };
}

export const POST = withRouteHandler(async (request) => {
  const context = await resolveRequest(request);
  if (context.response) return context.response;

  const { user, prisma, anime } = context;

  await prisma.watchlist.upsert({
    where: { userId_animeId: { userId: user.id, animeId: anime.id } },
    update: {},
    create: { userId: user.id, animeId: anime.id },
  });

  return jsonCreated({ saved: true });
});

export const DELETE = withRouteHandler(async (request) => {
  const context = await resolveRequest(request);
  if (context.response) return context.response;

  const { user, prisma, anime } = context;

  const result = await prisma.watchlist.deleteMany({
    where: { userId: user.id, animeId: anime.id },
  });

  return jsonOk({ saved: false, removed: result.count > 0 });
});
