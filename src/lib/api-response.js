import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

export function jsonOk(data, init = {}) {
  return NextResponse.json({ data }, { status: 200, ...init });
}

export function jsonCreated(data) {
  return NextResponse.json({ data }, { status: 201 });
}

export function jsonError(message, status = 400, code, requestId) {
  return NextResponse.json(
    {
      error: {
        message,
        ...(code ? { code } : {}),
        ...(requestId ? { requestId } : {}),
      },
    },
    {
      status,
      ...(requestId ? { headers: { "x-request-id": requestId } } : {}),
    },
  );
}

export function withRouteHandler(handler) {
  return async function routeHandler(request, context) {
    try {
      return await handler(request, context);
    } catch (error) {
      // Next uses these digests for its own control flow (prerender bailout,
      // redirects, notFound). Rethrow them so the framework can decide,
      // rather than answering with a 500.
      const digest = error?.digest;
      if (
        digest === "DYNAMIC_SERVER_USAGE" ||
        digest === "NEXT_STATIC_GEN_BAILOUT" ||
        (typeof digest === "string" && digest.startsWith("NEXT_")) ||
        (error instanceof Error &&
          error.message.includes("During prerendering"))
      ) {
        throw error;
      }

      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2002") {
          return jsonError(
            "A record with these details already exists.",
            409,
            "CONFLICT",
          );
        }
        if (error.code === "P2025") {
          return jsonError("The requested record was not found.", 404, "NOT_FOUND");
        }
        if (error.code === "P2003" || error.code === "P2014") {
          return jsonError(
            "This operation would break a required relationship.",
            400,
            "RELATION_CONSTRAINT",
          );
        }
      }

      const requestId = globalThis.crypto.randomUUID();
      console.error(
        `[api] ${requestId} unhandled route error:`,
        error instanceof Error ? `${error.name}: ${error.message}` : error,
      );

      return jsonError(
        "Something went wrong. Please try again.",
        500,
        "INTERNAL_ERROR",
        requestId,
      );
    }
  };
}
