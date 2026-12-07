import { getPrisma } from "@/lib/prisma";
import {
  getVideoObjectText,
  isVideoStorageConfigured,
  presignVideoGet,
} from "@/lib/storage";
import {
  dirOfKey,
  extensionOf,
  isAllowedHlsAsset,
  isExternalHttpUrl,
  isManagedVideoKey,
  relativeToBase,
  resolveSiblingKey,
} from "@/lib/media-keys";

export const PLAYBACK_TTL_SECONDS = 2 * 60 * 60;
export const DOWNLOAD_TTL_SECONDS = 10 * 60;

const QUALITY_SUFFIX = {
  Q240: "240p",
  Q360: "360p",
  Q720: "720p",
  Q1080: "1080p",
};

const ASSET_FIELDS = {
  id: true,
  kind: true,
  quality: true,
  label: true,
  url: true,
  isDownloadable: true,
};

function visibleEpisode(now = new Date()) {
  return {
    isPublished: true,
    OR: [{ airDate: null }, { airDate: { lte: now } }],
    anime: { isPublished: true },
  };
}

export function isMissingObject(error) {
  return (
    error?.name === "NoSuchKey" ||
    error?.name === "NotFound" ||
    error?.$metadata?.httpStatusCode === 404
  );
}

export async function findPlayableAsset(assetId) {
  if (!assetId) return null;
  return getPrisma().mediaAsset.findFirst({
    where: {
      id: assetId,
      isPublished: true,
      episode: visibleEpisode(),
    },
    select: ASSET_FIELDS,
  });
}

export async function findDownloadableAsset(assetId) {
  if (!assetId) return null;
  return getPrisma().mediaAsset.findFirst({
    where: {
      id: assetId,
      isPublished: true,
      isDownloadable: true,
      kind: { in: ["MP4", "HLS"] },
      episode: visibleEpisode(),
    },
    select: {
      ...ASSET_FIELDS,
      episode: {
        select: {
          number: true,
          anime: { select: { slug: true } },
        },
      },
    },
  });
}

function proxyUrl(route, assetId, relativePath) {
  const params = new URLSearchParams({ assetId });
  if (relativePath) params.set("path", relativePath);
  return `/api/media/${route}?${params}`;
}

// Playback never sees a bucket key: MP4 gets a short-lived presigned URL and
// HLS goes through same-origin proxy routes that re-authorize each request.
export async function buildPlaybackSource(asset) {
  if (!asset) return null;

  const base = {
    assetId: asset.id,
    kind: asset.kind,
    quality: asset.quality ?? "UNKNOWN",
    label: asset.label ?? null,
    isDownloadable: Boolean(asset.isDownloadable),
    expiresAt: null,
  };

  if (asset.kind === "HLS") {
    if (isExternalHttpUrl(asset.url)) {
      return { ...base, url: asset.url };
    }
    if (!isManagedVideoKey(asset.url) || !isVideoStorageConfigured()) {
      console.warn(
        `[media] HLS asset ${asset.id} is not backed by configured video storage.`,
      );
      return null;
    }
    return { ...base, url: proxyUrl("hls", asset.id) };
  }

  if (asset.kind === "MP4") {
    if (isExternalHttpUrl(asset.url)) {
      return { ...base, url: asset.url };
    }
    if (!isManagedVideoKey(asset.url) || !isVideoStorageConfigured()) {
      console.warn(
        `[media] MP4 asset ${asset.id} is not backed by configured video storage.`,
      );
      return null;
    }
    return {
      ...base,
      url: await presignVideoGet(asset.url, { expiresIn: PLAYBACK_TTL_SECONDS }),
      expiresAt: Date.now() + PLAYBACK_TTL_SECONDS * 1000,
    };
  }

  return null;
}

export function resolveHlsObjectKey(asset, relativePath) {
  const baseKey = asset?.url;
  if (!isManagedVideoKey(baseKey)) return null;
  if (!relativePath) return baseKey;

  const key = resolveSiblingKey(baseKey, relativePath);
  if (!key) return null;

  // Segments and sub-playlists must live under the episode folder that owns
  // the playlist; the proxy never reads arbitrary bucket objects.
  const rootDir = dirOfKey(baseKey);
  if (rootDir && !key.startsWith(`${rootDir}/`)) return null;

  return isAllowedHlsAsset(key) ? key : null;
}

export async function readHlsPlaylist(assetId, relativePath) {
  const asset = await findPlayableAsset(assetId);
  if (!asset || asset.kind !== "HLS" || isExternalHttpUrl(asset.url)) {
    return null;
  }
  if (!isVideoStorageConfigured()) return null;

  const key = resolveHlsObjectKey(asset, relativePath);
  if (!key || extensionOf(key) !== "m3u8") return null;

  try {
    const text = await getVideoObjectText(key);
    return { asset, key, text };
  } catch (error) {
    if (isMissingObject(error)) return null;
    throw error;
  }
}

export function rewriteHlsPlaylist(text, asset, playlistKey) {
  const rewrite = (reference) => {
    const trimmed = String(reference).trim();
    if (!trimmed || trimmed.startsWith("data:")) return reference;
    if (isExternalHttpUrl(trimmed)) return trimmed;

    const key = resolveSiblingKey(playlistKey, trimmed);
    if (!key || !isAllowedHlsAsset(key)) return trimmed;

    const path = relativeToBase(asset.url, key);
    return extensionOf(key) === "m3u8"
      ? proxyUrl("hls", asset.id, path)
      : proxyUrl("segment", asset.id, path);
  };

  return text
    .split(/\r?\n/)
    .map((line) => {
      if (!line.trim()) return line;
      if (line.trimStart().startsWith("#")) {
        return line.replace(
          /URI="([^"]*)"/g,
          (_match, uri) => `URI="${rewrite(uri)}"`,
        );
      }
      return rewrite(line);
    })
    .join("\n");
}

export function downloadFileName(asset) {
  const slug = asset?.episode?.anime?.slug || "aime";
  const number =
    asset?.episode?.number != null
      ? `-ep${String(asset.episode.number).padStart(2, "0")}`
      : "";
  const quality =
    QUALITY_SUFFIX[asset?.quality] ?? String(asset?.kind ?? "file").toLowerCase();
  const extension =
    extensionOf(asset?.url) || (asset?.kind === "HLS" ? "m3u8" : "mp4");
  return `${slug}${number}-${quality}.${extension}`;
}
