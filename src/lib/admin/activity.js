import { getPrisma } from "@/lib/prisma";

export async function logAdminActivity({
  request,
  adminId,
  action,
  entityType,
  entityId = null,
  metadata = null,
}) {
  try {
    const forwarded = request?.headers?.get("x-forwarded-for");
    const ipAddress = forwarded
      ? forwarded.split(",")[0].trim().slice(0, 64)
      : null;

    await getPrisma().adminActivityLog.create({
      data: {
        adminId: adminId ?? null,
        action,
        entityType,
        entityId: entityId ?? null,
        metadata: metadata ?? undefined,
        ipAddress,
      },
    });
  } catch (error) {
    console.error(
      "[admin] activity log failed:",
      error instanceof Error ? error.message : "unknown error",
    );
  }
}
