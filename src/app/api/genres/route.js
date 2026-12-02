import { getGenreOptions } from "@/lib/catalog";
import { getPrisma } from "@/lib/prisma";
import { jsonOk, withRouteHandler } from "@/lib/api-response";
import { guardRequest } from "@/lib/arcjet";

export const GET = withRouteHandler(async (request) => {
  const gate = await guardRequest(request);
  if (gate) return gate;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim().toLowerCase();
  const genres = await getGenreOptions(getPrisma());
  const items = q
    ? genres.filter((genre) => genre.name.toLowerCase().includes(q))
    : genres;

  return jsonOk({ items });
});
