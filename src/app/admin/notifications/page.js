import Link from "next/link";
import { Bell, Pencil, Plus } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import { formatRelativeDate } from "@/lib/format";
import AdminPageHeader from "../_components/AdminPageHeader";
import EmptyPanel from "../_components/EmptyPanel";
import StatusPill from "../_components/StatusPill";

export const metadata = {
  title: "Notifications",
};

const TYPE_LABELS = {
  EPISODE: "Episode",
  ANNOUNCEMENT: "Announcement",
  ACCOUNT: "Account",
  SYSTEM: "System",
};

const AUDIENCE_LABELS = {
  ALL: "Everyone",
  ADMINS: "Admins",
  SPECIFIC: "Specific users",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function AdminNotificationsPage() {
  await requireAdminPage("notifications.manage");
  const prisma = getPrisma();

  const [notifications, readGroups] = await Promise.all([
    prisma.notification.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        title: true,
        type: true,
        audience: true,
        isPublished: true,
        publishedAt: true,
        createdAt: true,
        _count: { select: { recipients: true } },
      },
    }),
    prisma.userNotification.groupBy({
      by: ["notificationId"],
      where: { readAt: { not: null } },
      _count: { _all: true },
    }),
  ]);

  const readCounts = new Map(
    readGroups.map((entry) => [entry.notificationId, entry._count._all]),
  );

  return (
    <div className="mx-auto w-full max-w-5xl">
      <AdminPageHeader
        eyebrow="Community"
        title="Notifications"
        description="Announcements delivered to the notification bell on the public site."
        actions={
          <Link href="/admin/notifications/new" className="btn btn-gold btn-sm">
            <Plus className="h-4 w-4" aria-hidden="true" />
            New notification
          </Link>
        }
      />

      {notifications.length ? (
        <ol className="mt-8 divide-y divide-white/5">
          {notifications.map((notification) => {
            const recipients = notification._count.recipients;
            const reads = readCounts.get(notification.id) ?? 0;
            return (
              <li
                key={notification.id}
                className="flex flex-wrap items-center gap-4 py-4"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-gold-500/25 bg-gold-500/10 text-gold-200">
                  <Bell className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/notifications/${notification.id}`}
                      className="truncate text-sm font-medium text-ink transition hover:text-gold-200"
                    >
                      {notification.title}
                    </Link>
                    <StatusPill
                      label={notification.isPublished ? "Published" : "Draft"}
                    />
                    <StatusPill
                      label={TYPE_LABELS[notification.type]}
                      tone="sky"
                    />
                  </div>
                  <p className="mt-1 text-xs text-ink-subtle">
                    {AUDIENCE_LABELS[notification.audience]} ·{" "}
                    {notification.isPublished && notification.publishedAt
                      ? `published ${formatRelativeDate(notification.publishedAt)}`
                      : `created ${formatRelativeDate(notification.createdAt)}`}
                    {notification.isPublished
                      ? ` · ${recipients} delivered · ${reads} read`
                      : ""}
                  </p>
                </div>
                <Link
                  href={`/admin/notifications/${notification.id}`}
                  className="btn btn-outline btn-sm"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </Link>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="mt-8">
          <EmptyPanel
            icon={Bell}
            title="No notifications yet"
            description="Publish an announcement to reach your audience in the site bell."
          >
            <Link
              href="/admin/notifications/new"
              className="btn btn-gold btn-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              New notification
            </Link>
          </EmptyPanel>
        </div>
      )}
    </div>
  );
}
