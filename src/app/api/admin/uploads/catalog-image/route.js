import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { withAdmin } from "@/lib/admin/route";
import { jsonCreated, jsonError } from "@/lib/api-response";
import { isImageStorageConfigured, uploadImageObject } from "@/lib/storage";

const MAX_BYTES = 5 * 1024 * 1024;
const KINDS = new Set(["poster", "banner", "thumbnail"]);
const EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function sniffImageType(buffer) {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    )
  ) {
    return "image/png";
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export const POST = withAdmin("anime.manage", async (request) => {
  let formData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError("Upload an image file.", 400, "INVALID_BODY");
  }

  const kind = String(formData.get("kind") ?? "");
  if (!KINDS.has(kind)) {
    return jsonError("Unknown image type.", 400, "INVALID_KIND");
  }

  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) {
    return jsonError("Choose an image to upload.", 400, "NO_FILE");
  }
  if (file.size > MAX_BYTES) {
    return jsonError("Images must be 5 MB or smaller.", 413, "FILE_TOO_LARGE");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  // Trust the bytes, not the browser-supplied MIME type.
  const type = sniffImageType(buffer);
  if (!type) {
    return jsonError("Use a JPG, PNG or WebP image.", 400, "INVALID_TYPE");
  }

  const fileName = `${randomUUID()}.${EXTENSIONS[type]}`;

  try {
    if (isImageStorageConfigured()) {
      const url = await uploadImageObject(
        `catalog/${kind}/${fileName}`,
        buffer,
        type,
      );
      return jsonCreated({ url });
    }

    const directory = join(process.cwd(), "uploads", "catalog", kind);
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, fileName), buffer);
    return jsonCreated({ url: `/uploads/catalog/${kind}/${fileName}` });
  } catch (error) {
    console.error(
      "[admin] catalog image upload failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return jsonError("Could not save the image. Try again.", 500, "UPLOAD_FAILED");
  }
});
