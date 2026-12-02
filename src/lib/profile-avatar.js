import { unlink } from "node:fs/promises";
import { join } from "node:path";
import { deleteImageObject, imageKeyFromUrl } from "@/lib/storage";

const LOCAL_AVATAR_PREFIX = "/uploads/avatars/";

function localAvatarPath(url, userId) {
  if (!url || !url.startsWith(`${LOCAL_AVATAR_PREFIX}${userId}/`)) return null;
  if (url.includes("..") || url.includes("\\")) return null;
  return join(
    process.cwd(),
    "uploads",
    ...url.slice("/uploads/".length).split("/"),
  );
}

export async function deleteStoredAvatar(url, userId) {
  if (!url) return;

  const filePath = localAvatarPath(url, userId);
  if (filePath) {
    await unlink(filePath).catch(() => {});
  }

  const key = imageKeyFromUrl(url);
  if (key?.startsWith(`avatars/${userId}/`)) {
    await deleteImageObject(key);
  }
}
