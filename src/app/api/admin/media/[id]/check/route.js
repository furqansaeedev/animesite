import { withAdmin } from "@/lib/admin/route";
import { getPrisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/api-response";
import { isManagedVideoKey } from "@/lib/media-keys";
import {
  headVideoObject,
  isVideoStorageConfigured,
} from "@/lib/storage";

const PRIVATE_HOST =
  /^(localhost|127\.|0\.0\.0\.0|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|\[::1\]|::1)/i;

export const GET = withAdmin("media.manage", async (request, context) => {
  const { id } = await context.params;
  const media = await getPrisma().mediaAsset.findUnique({
    where: { id },
    select: { url: true },
  });

  if (!media) {
    return jsonError("That source no longer exists.", 404, "NOT_FOUND");
  }

  if (isManagedVideoKey(media.url)) {
    if (!isVideoStorageConfigured()) {
      return jsonOk({
        reachable: false,
        reason: "Video storage is not configured.",
      });
    }

    try {
      const head = await headVideoObject(media.url);
      return jsonOk({
        reachable: true,
        status: 200,
        contentType: head.contentType,
        contentLength: head.contentLength,
      });
    } catch (error) {
      const missing =
        error?.name === "NotFound" ||
        error?.name === "NoSuchKey" ||
        error?.$metadata?.httpStatusCode === 404;
      return jsonOk({
        reachable: false,
        reason: missing
          ? "No object exists at that storage key."
          : "The object could not be read from storage.",
      });
    }
  }

  let target;
  try {
    target = new URL(media.url);
  } catch {
    return jsonOk({ reachable: false, reason: "The stored URL is not valid." });
  }

  if (target.protocol !== "http:" && target.protocol !== "https:") {
    return jsonOk({
      reachable: false,
      reason: "Only http and https sources can be checked.",
    });
  }

  if (PRIVATE_HOST.test(target.hostname)) {
    return jsonOk({
      reachable: false,
      reason: "Private and local addresses cannot be checked.",
    });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);

  try {
    // Follow redirects manually so every hop is re-checked for private targets.
    let current = target;
    let response = null;

    for (let hop = 0; hop <= 3; hop += 1) {
      const result = await fetch(current, {
        method: "HEAD",
        redirect: "manual",
        signal: controller.signal,
        headers: { "User-Agent": "AIME-Admin/1.0" },
      });

      if (result.status < 300 || result.status >= 400) {
        response = result;
        break;
      }

      const location = result.headers.get("location");
      if (!location) {
        response = result;
        break;
      }

      let next;
      try {
        next = new URL(location, current);
      } catch {
        response = result;
        break;
      }

      if (
        (next.protocol !== "http:" && next.protocol !== "https:") ||
        PRIVATE_HOST.test(next.hostname)
      ) {
        return jsonOk({
          reachable: false,
          reason: "The source redirected to a blocked address.",
        });
      }

      current = next;
    }

    if (!response) {
      return jsonOk({
        reachable: false,
        reason: "The source redirected too many times.",
      });
    }

    return jsonOk({
      reachable:
        response.ok || response.status === 403 || response.status === 405,
      status: response.status,
      contentType: response.headers.get("content-type"),
    });
  } catch (error) {
    return jsonOk({
      reachable: false,
      reason:
        error?.name === "AbortError"
          ? "The source timed out."
          : "The source could not be reached.",
    });
  } finally {
    clearTimeout(timer);
  }
});
