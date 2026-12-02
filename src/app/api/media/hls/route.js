import { jsonError, withRouteHandler } from "@/lib/api-response";
import { readHlsPlaylist, rewriteHlsPlaylist } from "@/lib/media";
import { guardRequest } from "@/lib/arcjet";

export const GET = withRouteHandler(async (request) => {
  const gate = await guardRequest(request);
  if (gate) return gate;

  const url = new URL(request.url);
  const assetId = url.searchParams.get("assetId");

  if (!assetId) {
    return jsonError("Missing media reference.", 400, "BAD_REQUEST");
  }

  const playlist = await readHlsPlaylist(assetId, url.searchParams.get("path"));
  if (!playlist) {
    return jsonError("That playlist could not be found.", 404, "NOT_FOUND");
  }

  const body = rewriteHlsPlaylist(playlist.text, playlist.asset, playlist.key);

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.apple.mpegurl",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
