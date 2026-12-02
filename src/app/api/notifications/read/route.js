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

  let payload;
  try {
    payload = await request.json();
  } catch {
    payload = null;
  }

  const id = typeof payload?.id === "string" ? payload.id : "";
  if (!id) {
    return jsonError("Missing notification.", 422, "VALIDATION_ERROR");
  }

  const result = await getPrisma().userNotification.updateMany({
    where: { id, userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });

  return jsonOk({ updated: result.count });
});
