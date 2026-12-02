import { getPrisma } from "@/lib/prisma";
import { jsonError, jsonOk, withRouteHandler } from "@/lib/api-response";
import { guardRequest } from "@/lib/arcjet";

export const GET = withRouteHandler(async (request) => {
  const gate = await guardRequest(request);
  if (gate) return gate;

  let prisma;

  try {
    prisma = getPrisma();
  } catch {
    return jsonError(
      "Database is not configured.",
      503,
      "DATABASE_NOT_CONFIGURED",
    );
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    console.error(
      "[health] database ping failed:",
      error instanceof Error ? error.message : "unknown error",
    );

    return jsonError("Database unavailable.", 503, "DATABASE_UNAVAILABLE");
  }

  return jsonOk({ status: "ok", database: "connected" });
});
