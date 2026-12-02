import { getCurrentUser } from "@/lib/getCurrentUser";
import { getPrisma } from "@/lib/prisma";
import { jsonError, jsonOk, withRouteHandler } from "@/lib/api-response";
import { guardRequest } from "@/lib/arcjet";

export const GET = withRouteHandler(async (request) => {
  const gate = await guardRequest(request);
  if (gate) return gate;

  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Sign in to view notifications.", 401, "UNAUTHORIZED");
  }

  const prisma = getPrisma();
  const [items, unreadCount] = await Promise.all([
    prisma.userNotification.findMany({
      where: { userId: user.id, notification: { isPublished: true } },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        readAt: true,
        notification: {
          select: {
            title: true,
            message: true,
            type: true,
            linkUrl: true,
            publishedAt: true,
          },
        },
      },
    }),
    prisma.userNotification.count({
      where: {
        userId: user.id,
        readAt: null,
        notification: { isPublished: true },
      },
    }),
  ]);

  return jsonOk({
    unreadCount,
    items: items.map((item) => ({
      id: item.id,
      readAt: item.readAt ? item.readAt.toISOString() : null,
      title: item.notification.title,
      message: item.notification.message,
      type: item.notification.type,
      linkUrl: item.notification.linkUrl,
      publishedAt: item.notification.publishedAt
        ? item.notification.publishedAt.toISOString()
        : null,
    })),
  });
});
