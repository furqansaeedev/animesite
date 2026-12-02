"use server";

import bcrypt from "bcrypt";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/getCurrentUser";
import { getPrisma } from "@/lib/prisma";
import { deleteStoredAvatar } from "@/lib/profile-avatar";
import { guardAction } from "@/lib/arcjet";

const BCRYPT_ROUNDS = 12;

const accountSchema = z.object({
  name: z
    .string()
    .trim()
    .max(80, "Keep your display name under 80 characters.")
    .transform((value) => (value.length ? value : null)),
  username: z
    .string()
    .trim()
    .min(3, "Use at least 3 characters.")
    .max(24, "Use at most 24 characters.")
    .regex(/^[a-zA-Z0-9_]+$/, "Use letters, numbers and underscores only.")
    .transform((value) => value.toLowerCase()),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password."),
  newPassword: z
    .string()
    .min(8, "Use at least 8 characters.")
    .max(72, "Use at most 72 characters.")
    .regex(/[A-Za-z]/, "Include at least one letter.")
    .regex(/[0-9]/, "Include at least one number."),
});

function revalidateAccount() {
  revalidatePath("/settings");
  revalidatePath("/profile");
  revalidatePath("/");
}

export async function updateAccount(input) {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Sign in to update your account." };
  }

  const parsed = accountSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check your details and try again.",
    };
  }

  const { name, username } = parsed.data;
  const prisma = getPrisma();

  const taken = await prisma.user.findFirst({
    where: { username, NOT: { id: user.id } },
    select: { id: true },
  });
  if (taken) {
    return { error: "That username is already taken." };
  }

  if (name === user.name && username === user.username) {
    return { ok: true, unchanged: true };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { name, username },
  });

  revalidateAccount();
  return { ok: true };
}

export async function changePassword(input) {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Sign in to change your password." };
  }

  // Stolen-session brute force against the current password is throttled.
  const limited = await guardAction("sensitive");
  if (limited) return limited;

  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check your passwords and try again.",
    };
  }

  const { currentPassword, newPassword } = parsed.data;
  const prisma = getPrisma();

  const record = await prisma.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  if (!record?.passwordHash) {
    return { error: "This account has no password to change." };
  }

  const matches = await bcrypt.compare(currentPassword, record.passwordHash);
  if (!matches) {
    return { error: "Your current password is incorrect." };
  }

  if (currentPassword === newPassword) {
    return { error: "Choose a password you haven't used just now." };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await bcrypt.hash(newPassword, BCRYPT_ROUNDS),
      sessionVersion: { increment: 1 },
    },
  });

  revalidateAccount();
  return { ok: true, signedOut: true };
}

export async function deleteAccount({ password } = {}) {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Sign in to delete your account." };
  }

  const limited = await guardAction("sensitive");
  if (limited) return limited;

  const prisma = getPrisma();
  const record = await prisma.user.findUnique({
    where: { id: user.id },
    select: { email: true, image: true, passwordHash: true },
  });

  if (!record) {
    return { error: "That account no longer exists." };
  }

  if (record.passwordHash) {
    if (typeof password !== "string" || !password) {
      return { error: "Enter your password to confirm." };
    }
    const matches = await bcrypt.compare(password, record.passwordHash);
    if (!matches) {
      return { error: "That password is incorrect." };
    }
  }

  try {
    await prisma.$transaction([
      prisma.pageView.deleteMany({ where: { userId: user.id } }),
      prisma.verificationToken.deleteMany({
        where: { identifier: record.email },
      }),
      prisma.user.delete({ where: { id: user.id } }),
    ]);
  } catch (error) {
    console.error(
      "[settings] account deletion failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not delete your account. Try again." };
  }

  await deleteStoredAvatar(record.image, user.id);

  return { ok: true };
}
