import { Readable } from "node:stream";
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { contentTypeForKey, isManagedVideoKey } from "@/lib/media-keys";

const ENDPOINT = (process.env.B2_ENDPOINT || "").replace(/\/+$/, "");
const REGION = process.env.B2_REGION || "auto";

const VIDEOS_BUCKET = process.env.B2_VIDEOS_BUCKET;
const VIDEOS_ACCESS_KEY_ID = process.env.B2_VIDEOS_ACCESS_KEY_ID;
const VIDEOS_SECRET_ACCESS_KEY = process.env.B2_VIDEOS_SECRET_ACCESS_KEY;

const IMAGES_BUCKET = process.env.B2_IMAGES_BUCKET;
const IMAGES_ACCESS_KEY_ID = process.env.B2_IMAGES_ACCESS_KEY_ID;
const IMAGES_SECRET_ACCESS_KEY = process.env.B2_IMAGES_SECRET_ACCESS_KEY;
const IMAGES_PUBLIC_URL = (process.env.B2_IMAGES_PUBLIC_URL || "").replace(
  /\/+$/,
  "",
);

// The .env ships with YOUR-... placeholders until the public image bucket
// exists, so treat those as unset instead of reporting bad credentials.
function isReal(value) {
  return Boolean(value) && !value.startsWith("YOUR-");
}

export function isVideoStorageConfigured() {
  return Boolean(
    ENDPOINT &&
      isReal(VIDEOS_BUCKET) &&
      isReal(VIDEOS_ACCESS_KEY_ID) &&
      isReal(VIDEOS_SECRET_ACCESS_KEY),
  );
}

export function isImageStorageConfigured() {
  return Boolean(
    ENDPOINT &&
      isReal(IMAGES_BUCKET) &&
      isReal(IMAGES_ACCESS_KEY_ID) &&
      isReal(IMAGES_SECRET_ACCESS_KEY) &&
      /^https?:\/\//.test(IMAGES_PUBLIC_URL),
  );
}

const clients = new Map();

function getClient(accessKeyId, secretAccessKey) {
  const id = `${accessKeyId}:${REGION}:${ENDPOINT}`;
  if (!clients.has(id)) {
    clients.set(
      id,
      new S3Client({
        region: REGION,
        endpoint: ENDPOINT,
        forcePathStyle: true,
        credentials: { accessKeyId, secretAccessKey },
      }),
    );
  }
  return clients.get(id);
}

function videoClient() {
  if (!isVideoStorageConfigured()) {
    throw new Error("Video storage is not configured.");
  }
  return getClient(VIDEOS_ACCESS_KEY_ID, VIDEOS_SECRET_ACCESS_KEY);
}

function imageClient() {
  if (!isImageStorageConfigured()) {
    throw new Error("Image storage is not configured.");
  }
  return getClient(IMAGES_ACCESS_KEY_ID, IMAGES_SECRET_ACCESS_KEY);
}

// Presigned playback/download URLs are created on demand; they are never
// written to the database.
export async function presignVideoGet(
  key,
  { expiresIn = 2 * 60 * 60, downloadName } = {},
) {
  if (!isManagedVideoKey(key)) {
    throw new Error("Invalid video object key.");
  }
  const command = new GetObjectCommand({
    Bucket: VIDEOS_BUCKET,
    Key: key,
    ...(downloadName
      ? {
          ResponseContentDisposition: `attachment; filename="${String(
            downloadName,
          ).replace(/["\\\r\n]/g, "")}"`,
        }
      : {}),
  });
  return getSignedUrl(videoClient(), command, { expiresIn });
}

export async function getVideoObjectText(key) {
  if (!isManagedVideoKey(key)) throw new Error("Invalid video object key.");
  const response = await videoClient().send(
    new GetObjectCommand({ Bucket: VIDEOS_BUCKET, Key: key }),
  );
  return response.Body.transformToString();
}

export async function headVideoObject(key) {
  if (!isManagedVideoKey(key)) throw new Error("Invalid video object key.");
  const response = await videoClient().send(
    new HeadObjectCommand({ Bucket: VIDEOS_BUCKET, Key: key }),
  );
  return {
    contentLength: response.ContentLength,
    contentType: response.ContentType,
  };
}

export async function streamVideoObject(key, { range } = {}) {
  if (!isManagedVideoKey(key)) throw new Error("Invalid video object key.");
  const response = await videoClient().send(
    new GetObjectCommand({
      Bucket: VIDEOS_BUCKET,
      Key: key,
      ...(range ? { Range: range } : {}),
    }),
  );

  const body = response.Body;
  const stream =
    typeof body.transformToWebStream === "function"
      ? body.transformToWebStream()
      : Readable.toWeb(body);

  return {
    stream,
    status: response.ContentRange ? 206 : 200,
    headers: {
      "Content-Type":
        response.ContentType || contentTypeForKey(key) || "application/octet-stream",
      ...(response.ContentLength != null
        ? { "Content-Length": String(response.ContentLength) }
        : {}),
      ...(response.ContentRange
        ? { "Content-Range": response.ContentRange }
        : {}),
      "Accept-Ranges": "bytes",
    },
  };
}

export async function uploadImageObject(key, body, contentType) {
  await imageClient().send(
    new PutObjectCommand({
      Bucket: IMAGES_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return imagePublicUrl(key);
}

export async function deleteImageObject(key) {
  try {
    await imageClient().send(
      new DeleteObjectCommand({ Bucket: IMAGES_BUCKET, Key: key }),
    );
  } catch {
    // Removing the previous object is best-effort; the profile no longer
    // points at it.
  }
}

export function imagePublicUrl(key) {
  if (!IMAGES_PUBLIC_URL) {
    throw new Error("Image public URL is not configured.");
  }
  return `${IMAGES_PUBLIC_URL}/${key}`;
}

export function imageKeyFromUrl(url) {
  if (!url || !IMAGES_PUBLIC_URL) return null;
  const base = `${IMAGES_PUBLIC_URL}/`;
  return url.startsWith(base) ? url.slice(base.length) : null;
}
