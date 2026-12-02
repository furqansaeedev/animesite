import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { guardRequest } from "@/lib/arcjet";
import { jsonError, jsonOk, withRouteHandler } from "@/lib/api-response";
import { pageViewSchema } from "@/lib/validation/admin";

const EXCLUDED_PREFIXES = ["/admin", "/api", "/_next"];

export const POST = withRouteHandler(async (request) => {
  const gate = await guardRequest(request);
  if (gate) return gate;

  let payload;
  try {
    payload = await request.json();
  } catch {
    payload = null;
  }

  const parsed = pageViewSchema.safeParse(payload);
  if (!parsed.success) {
    return jsonError("Invalid page view.", 422, "VALIDATION_ERROR");
  }

  const path = parsed.data.path.split(/[?#]/)[0];
  if (EXCLUDED_PREFIXES.some((prefix) => path.startsWith(prefix))) {
    return jsonOk({ tracked: false });
  }

  const session = await auth();
  const prisma = getPrisma();

  await prisma.pageView.create({
    data: {
      path: path.slice(0, 512),
      visitorId: parsed.data.visitorId || null,
      userId: session?.user?.id ?? null,
    },
  });

  return jsonOk({ tracked: true });
});
