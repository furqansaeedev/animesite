import { searchAnimeSuggestions } from "@/lib/catalog";
import { getPrisma } from "@/lib/prisma";
import { jsonError, jsonOk, withRouteHandler } from "@/lib/api-response";
import { searchSuggestionQuerySchema } from "@/lib/validation/catalog";
import { guardRequest } from "@/lib/arcjet";

export const GET = withRouteHandler(async (request) => {
  const gate = await guardRequest(request);
  if (gate) return gate;

  const { searchParams } = new URL(request.url);
  const parsed = searchSuggestionQuerySchema.safeParse({
    q: searchParams.get("q") ?? "",
  });

  if (!parsed.success) {
    return jsonError(
      "Search terms are limited to 80 characters.",
      422,
      "VALIDATION_ERROR",
    );
  }

  if (parsed.data.q.length < 2) {
    return jsonOk({ suggestions: [] });
  }

  const suggestions = await searchAnimeSuggestions(
    getPrisma(),
    parsed.data.q,
  );

  return jsonOk({ suggestions });
});
