import { jsonError, withRouteHandler } from "@/lib/api-response";
import {
  findPlayableAsset,
  isMissingObject,
  resolveHlsObjectKey,
} from "@/lib/media";
import { isExternalHttpUrl } from "@/lib/media-keys";
import { isVideoStorageConfigured, streamVideoObject } from "@/lib/storage";
import { guardRequest } from "@/lib/arcjet";

export const GET = withRouteHandler(async (request) => {
  // Segments are requested frequently during playback, so they use a much
  // higher per-IP ceiling than normal API calls.
  const gate = await guardRequest(request, "media");
  if (gate) return gate;

  const url = new URL(request.url);
  const assetId = url.searchParams.get("assetId");

  if (!assetId) {
    return jsonError("Missing media reference.", 400, "BAD_REQUEST");
  }

  const asset = await findPlayableAsset(assetId);
  if (!asset || asset.kind !== "HLS" || isExternalHttpUrl(asset.url)) {
    return jsonError("That file could not be found.", 404, "NOT_FOUND");
  }

  if (!isVideoStorageConfigured()) {
    return jsonError("Playback is not configured.", 503, "UNAVAILABLE");
  }

  const key = resolveHlsObjectKey(asset, url.searchParams.get("path"));
  if (!key) {
    return jsonError("That file could not be found.", 404, "NOT_FOUND");
  }

  let object;
  try {
    object = await streamVideoObject(key, {
      range: request.headers.get("range") ?? undefined,
    });
  } catch (error) {
    if (isMissingObject(error)) {
      return jsonError("That file could not be found.", 404, "NOT_FOUND");
    }
    throw error;
  }

  return new Response(object.stream, {
    status: object.status,
    headers: {
      ...object.headers,
      "Cache-Control": "private, max-age=600",
    },
  });
});
