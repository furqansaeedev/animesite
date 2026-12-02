import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Bell } from "lucide-react";
import { getCurrentUser } from "@/lib/getCurrentUser";
import { getPrisma } from "@/lib/prisma";
import NotificationsList from "./_components/NotificationsList";

export const metadata = {
  title: "Notifications",
};

// The notification list is per-user; blocking (dynamic) rendering is intended.
export const instant = false;

export default async function NotificationsPage() {
  await connection();
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?callbackUrl=/notifications");
  }

  const items = await getPrisma().userNotification.findMany({
    where: { userId: user.id, notification: { isPublished: true } },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      readAt: true,
      createdAt: true,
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
  });

  const serialized = items.map((item) => ({
    id: item.id,
    readAt: item.readAt ? item.readAt.toISOString() : null,
    createdAt: item.createdAt.toISOString(),
    title: item.notification.title,
    message: item.notification.message,
    type: item.notification.type,
    linkUrl: item.notification.linkUrl,
    publishedAt: item.notification.publishedAt
      ? item.notification.publishedAt.toISOString()
      : null,
  }));

  const unread = serialized.filter((item) => !item.readAt).length;

  return (
    <div className="shell max-w-3xl py-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">
            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
            Your bell
          </p>
          <h1 className="page-title mt-3">Notifications</h1>
          <p className="mt-2 text-sm text-ink-muted">
            {unread > 0
              ? `${unread} unread notification${unread === 1 ? "" : "s"}.`
              : "You are all caught up."}
          </p>
        </div>
      </header>

      <div className="mt-8">
        <NotificationsList items={serialized} />
      </div>
    </div>
  );
}
