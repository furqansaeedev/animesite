import { queryAnimeList } from "@/lib/catalog";
import { getPrisma } from "@/lib/prisma";
import { jsonOk, withRouteHandler } from "@/lib/api-response";
import { guardRequest } from "@/lib/arcjet";

export const GET = withRouteHandler(async (request) => {
  const gate = await guardRequest(request);
  if (gate) return gate;

  const { searchParams } = new URL(request.url);
  const { items, filters, pagination } = await queryAnimeList(
    getPrisma(),
    searchParams,
  );

  return jsonOk({ items, filters, pagination });
});
