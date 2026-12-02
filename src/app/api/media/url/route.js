import { guardRequest } from "@/lib/arcjet";
import { jsonError, jsonOk, withRouteHandler } from "@/lib/api-response";
import { buildPlaybackSource, findPlayableAsset } from "@/lib/media";

export const GET = withRouteHandler(async (request) => {
  const gate = await guardRequest(request);
  if (gate) return gate;

  const assetId = new URL(request.url).searchParams.get("assetId");
  if (!assetId) {
    return jsonError("Missing media reference.", 400, "BAD_REQUEST");
  }

  const asset = await findPlayableAsset(assetId);
  const source = await buildPlaybackSource(asset);

  if (!source || source.kind !== "MP4" || !source.url) {
    return jsonError("That source is not available.", 404, "NOT_FOUND");
  }

  return jsonOk(
    { url: source.url, expiresAt: source.expiresAt },
    { headers: { "Cache-Control": "no-store" } },
  );
});
