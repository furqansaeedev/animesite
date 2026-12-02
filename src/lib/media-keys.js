const KEY_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._\-/]{0,1023}$/;

const HLS_EXTENSIONS = new Set([
  "m3u8",
  "ts",
  "m4s",
  "mp4",
  "m4v",
  "aac",
  "vtt",
  "key",
  "jpg",
  "jpeg",
  "png",
  "webp",
  "avif",
]);

const CONTENT_TYPES = {
  m3u8: "application/vnd.apple.mpegurl",
  ts: "video/mp2t",
  m4s: "video/iso.segment",
  mp4: "video/mp4",
  m4v: "video/mp4",
  aac: "audio/aac",
  vtt: "text/vtt",
  key: "application/octet-stream",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
};

// A bare object key such as "aime/episodes/show/episode-01/720p.mp4".
// Anything that looks like a path, URL or traversal attempt is rejected.
export function isManagedVideoKey(value) {
  if (typeof value !== "string") return false;
  const key = value.trim();
  if (!key || key.startsWith("/") || /^(https?:)?\/\//i.test(key)) return false;
  if (key.includes("..") || key.includes("\\")) return false;
  return KEY_PATTERN.test(key);
}

export function isExternalHttpUrl(value) {
  return typeof value === "string" && /^https?:\/\/\S+$/i.test(value.trim());
}

export function isLocalAssetPath(value) {
  return typeof value === "string" && /^\/(?!\/)\S*$/.test(value.trim());
}

export function isVideoRef(value) {
  return isExternalHttpUrl(value) || isManagedVideoKey(value);
}

export function extensionOf(pathOrKey) {
  const clean = String(pathOrKey || "").split(/[?#]/)[0];
  const name = clean.slice(clean.lastIndexOf("/") + 1);
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}

export function contentTypeForKey(key) {
  return CONTENT_TYPES[extensionOf(key)] ?? null;
}

export function isAllowedHlsAsset(pathOrKey) {
  return HLS_EXTENSIONS.has(extensionOf(pathOrKey));
}

export function dirOfKey(key) {
  const index = String(key || "").lastIndexOf("/");
  return index === -1 ? "" : key.slice(0, index);
}

// Resolves a playlist reference (usually relative) against the directory of
// `baseKey`. Absolute URLs, protocol-relative URLs and escapes above the
// bucket root return null so callers never touch an arbitrary object.
export function resolveSiblingKey(baseKey, reference) {
  const clean = String(reference || "")
    .trim()
    .split("#")[0]
    .split("?")[0];
  if (!clean || clean.startsWith("/") || /^[a-z][a-z0-9+.-]*:/i.test(clean)) {
    return null;
  }

  const parts = dirOfKey(baseKey).split("/").filter(Boolean);
  for (const segment of clean.split("/")) {
    if (!segment || segment === ".") continue;
    if (segment === "..") {
      if (!parts.length) return null;
      parts.pop();
      continue;
    }
    parts.push(segment);
  }

  const key = parts.join("/");
  return isManagedVideoKey(key) ? key : null;
}

// Path form of `key` relative to the base playlist's directory, used when
// building same-origin proxy URLs.
export function relativeToBase(baseKey, key) {
  const dir = dirOfKey(baseKey);
  if (!dir) return key;
  const prefix = `${dir}/`;
  return key.startsWith(prefix) ? key.slice(prefix.length) : key;
}
