"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma";
import { requireAdminAction } from "@/lib/admin/guard";
import { logAdminActivity } from "@/lib/admin/activity";
import { notificationPayloadSchema } from "@/lib/validation/admin";

async function fanOut(prisma, notificationId, audience, audienceUserIds) {
  let users = [];

  if (audience === "SPECIFIC") {
    users = await prisma.user.findMany({
      where: { id: { in: audienceUserIds ?? [] }, isActive: true },
      select: { id: true },
    });
  } else {
    users = await prisma.user.findMany({
      where: {
        isActive: true,
        ...(audience === "ADMINS" ? { role: "ADMIN" } : {}),
      },
      select: { id: true },
    });
  }

  if (!users.length) return 0;

  const result = await prisma.userNotification.createMany({
    data: users.map((user) => ({ userId: user.id, notificationId })),
    skipDuplicates: true,
  });

  return result.count;
}

export async function saveNotification({ id = null, values }) {
  let admin;
  try {
    admin = await requireAdminAction("notifications.manage");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  const parsed = notificationPayloadSchema.safeParse(values);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the notification.",
    };
  }

  const data = parsed.data;
  const prisma = getPrisma();
  const publish = Boolean(data.isPublished);

  const existing = id
    ? await prisma.notification.findUnique({
        where: { id },
        select: { id: true, isPublished: true, publishedAt: true },
      })
    : null;

  if (id && !existing) return { error: "That notification no longer exists." };

  const payload = {
    title: data.title,
    message: data.message,
    type: data.type,
    linkUrl: data.linkUrl,
    audience: data.audience,
    audienceUserIds:
      data.audience === "SPECIFIC" ? (data.audienceUserIds ?? []) : [],
    isPublished: publish,
    publishedAt: publish ? (existing?.publishedAt ?? new Date()) : null,
    createdById: existing ? undefined : admin.id,
  };

  let notificationId = id;

  try {
    if (id) {
      await prisma.notification.update({ where: { id }, data: payload });
    } else {
      const created = await prisma.notification.create({
        data: payload,
        select: { id: true },
      });
      notificationId = created.id;
    }
  } catch (error) {
    console.error(
      "[admin] notification save failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not save this notification. Try again." };
  }

  let delivered = 0;
  if (publish) {
    delivered = await fanOut(
      prisma,
      notificationId,
      data.audience,
      data.audienceUserIds,
    );
  }

  await logAdminActivity({
    adminId: admin.id,
    action: publish ? "notification.published" : "notification.saved",
    entityType: "Notification",
    entityId: notificationId,
    metadata: { audience: data.audience, delivered },
  });

  revalidatePath("/admin/notifications");
  return { ok: true, id: notificationId };
}

export async function deleteNotification({ id }) {
  let admin;
  try {
    admin = await requireAdminAction("notifications.manage");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  const prisma = getPrisma();
  const notification = await prisma.notification.findUnique({
    where: { id },
    select: { id: true, title: true },
  });

  if (!notification) return { error: "That notification no longer exists." };

  try {
    await prisma.notification.delete({ where: { id } });
  } catch (error) {
    console.error(
      "[admin] notification delete failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not delete this notification. Try again." };
  }

  await logAdminActivity({
    adminId: admin.id,
    action: "notification.deleted",
    entityType: "Notification",
    entityId: id,
    metadata: { title: notification.title },
  });

  revalidatePath("/admin/notifications");
  return { ok: true };
}
