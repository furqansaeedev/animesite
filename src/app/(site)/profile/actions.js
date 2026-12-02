"use server";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/getCurrentUser";
import { getPrisma } from "@/lib/prisma";
import { deleteStoredAvatar } from "@/lib/profile-avatar";
import { isImageStorageConfigured, uploadImageObject } from "@/lib/storage";
import { guardAction } from "@/lib/arcjet";

const MAX_BYTES = 3 * 1024 * 1024;
const EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const LOCAL_AVATAR_PREFIX = "/uploads/avatars/";

function sniffImageType(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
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

async function readAvatar(formData) {
  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose an image to upload." };
  }
  if (file.size > MAX_BYTES) {
    return { error: "Images must be 3 MB or smaller." };
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  // Trust the bytes, not the browser-supplied MIME type.
  const type = sniffImageType(buffer);
  if (!type || !EXTENSIONS[type]) {
    return { error: "Use a JPG, PNG or WebP image." };
  }
  return {
    extension: EXTENSIONS[type],
    type,
    buffer,
  };
}

function revalidateProfile() {
  revalidatePath("/profile");
  revalidatePath("/");
}

export async function updateProfileImage(formData) {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Sign in to update your profile photo." };
  }

  const limited = await guardAction("upload");
  if (limited) return limited;

  const avatar = await readAvatar(formData);
  if (avatar.error) return avatar;

  if (!isImageStorageConfigured()) {
    const fileName = `${randomUUID()}.${avatar.extension}`;
    const directory = join(process.cwd(), "uploads", "avatars", user.id);
    try {
      await mkdir(directory, { recursive: true });
      await writeFile(join(directory, fileName), avatar.buffer);
    } catch (error) {
      console.error(
        "[profile] avatar save failed:",
        error instanceof Error ? error.message : "unknown error",
      );
      return { error: "Could not save the image. Try again." };
    }

    const url = `${LOCAL_AVATAR_PREFIX}${user.id}/${fileName}`;
    const prisma = getPrisma();
    const previous = await prisma.user.findUnique({
      where: { id: user.id },
      select: { image: true },
    });
    await prisma.user.update({ where: { id: user.id }, data: { image: url } });
    await deleteStoredAvatar(previous?.image, user.id);

    revalidateProfile();
    return { ok: true, url };
  }

  const key = `avatars/${user.id}/${randomUUID()}.${avatar.extension}`;
  let url;
  try {
    url = await uploadImageObject(key, avatar.buffer, avatar.type);
  } catch (error) {
    console.error(
      "[profile] avatar upload failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not upload the image. Try again." };
  }

  const prisma = getPrisma();
  const previous = await prisma.user.findUnique({
    where: { id: user.id },
    select: { image: true },
  });

  await prisma.user.update({ where: { id: user.id }, data: { image: url } });

  await deleteStoredAvatar(previous?.image, user.id);

  revalidateProfile();
  return { ok: true, url };
}

export async function removeProfileImage() {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Sign in to update your profile photo." };
  }

  const prisma = getPrisma();
  const previous = await prisma.user.findUnique({
    where: { id: user.id },
    select: { image: true },
  });

  await prisma.user.update({ where: { id: user.id }, data: { image: null } });

  await deleteStoredAvatar(previous?.image, user.id);

  revalidateProfile();
  return { ok: true };
}
