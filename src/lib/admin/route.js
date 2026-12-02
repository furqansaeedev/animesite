import { withRouteHandler } from "@/lib/api-response";
import { guardRequest } from "@/lib/arcjet";
import { authorizeAdmin } from "./guard";

export function withAdmin(permission, handler) {
  return withRouteHandler(async (request, context) => {
    const gate = await guardRequest(request);
    if (gate) return gate;

    const auth = await authorizeAdmin(permission);

    if (!auth.ok) {
      return auth.response;
    }

    return handler(request, context, auth.admin);
  });
}
