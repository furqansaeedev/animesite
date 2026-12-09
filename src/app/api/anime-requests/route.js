import { getPrisma } from "@/lib/prisma";
import { guardRequest } from "@/lib/arcjet";
import { jsonCreated, jsonError, withRouteHandler } from "@/lib/api-response";
import { animeRequestPayloadSchema } from "@/lib/validation/catalog";

function normalizeTitle(title) {
  return title
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export const POST = withRouteHandler(async (request) => {
  const gate = await guardRequest(request, "request");
  if (gate) return gate;

  let payload;
  try {
    payload = await request.json();
  } catch {
    payload = null;
  }

  const parsed = animeRequestPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? "Check the request details.",
      422,
      "VALIDATION_ERROR",
    );
  }

  const { title, note } = parsed.data;
  const normalizedTitle = normalizeTitle(title);

  if (normalizedTitle.length < 2) {
    return jsonError("Enter a longer anime title.", 422, "VALIDATION_ERROR");
  }

  const prisma = getPrisma();

  const existingAnime = await prisma.anime.findFirst({
    where: { title: { equals: title, mode: "insensitive" } },
    select: { slug: true, title: true },
  });

  if (existingAnime) {
    return jsonError(
      `${existingAnime.title} is already on AIME.`,
      409,
      "ALREADY_LISTED",
    );
  }

  try {
    await prisma.animeRequest.create({
      data: { title, normalizedTitle, note },
    });
  } catch (error) {
    if (error?.code === "P2002") {
      return jsonError(
        "This anime has already been requested and is in our queue.",
        409,
        "DUPLICATE_REQUEST",
      );
    }
    throw error;
  }

  return jsonCreated({ requested: true });
});
