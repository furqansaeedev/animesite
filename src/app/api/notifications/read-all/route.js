import { getCurrentUser } from "@/lib/getCurrentUser";
import { getPrisma } from "@/lib/prisma";
import { guardRequest } from "@/lib/arcjet";
import { jsonError, jsonOk, withRouteHandler } from "@/lib/api-response";

export const POST = withRouteHandler(async (request) => {
  const gate = await guardRequest(request);
  if (gate) return gate;

  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Sign in to continue.", 401, "UNAUTHORIZED");
  }

  const result = await getPrisma().userNotification.updateMany({
    where: { userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });

  return jsonOk({ updated: result.count });
});
