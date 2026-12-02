import { NextResponse } from "next/server";
import { jsonError, withRouteHandler } from "@/lib/api-response";
import {
  DOWNLOAD_TTL_SECONDS,
  downloadFileName,
  findDownloadableAsset,
} from "@/lib/media";
import { isExternalHttpUrl, isManagedVideoKey } from "@/lib/media-keys";
import { isVideoStorageConfigured, presignVideoGet } from "@/lib/storage";
import { guardRequest } from "@/lib/arcjet";

export const GET = withRouteHandler(async (request, context) => {
  const gate = await guardRequest(request);
  if (gate) return gate;

  const { assetId } = await context.params;
  const asset = await findDownloadableAsset(assetId);

  if (!asset) {
    return jsonError("That download is not available.", 404, "NOT_FOUND");
  }

  let target = asset.url;

  if (!isExternalHttpUrl(asset.url)) {
    if (!isManagedVideoKey(asset.url) || !isVideoStorageConfigured()) {
      return jsonError("Downloads are not configured.", 503, "UNAVAILABLE");
    }
    target = await presignVideoGet(asset.url, {
      expiresIn: DOWNLOAD_TTL_SECONDS,
      downloadName: downloadFileName(asset),
    });
  }

  return NextResponse.redirect(target, {
    status: 302,
    headers: { "Cache-Control": "no-store" },
  });
});
