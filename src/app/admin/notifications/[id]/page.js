import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/format";
import AdminPageHeader from "../../_components/AdminPageHeader";
import ConfirmActionButton from "../../_components/ConfirmActionButton";
import NotificationForm from "../_components/NotificationForm";
import { deleteNotification } from "../actions";

export const metadata = {
  title: "Edit notification",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function EditNotificationPage({ params }) {
  await requireAdminPage("notifications.manage");
  const { id } = await params;
  const prisma = getPrisma();

  const [notification, users, readCount] = await Promise.all([
    prisma.notification.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        message: true,
        type: true,
        linkUrl: true,
        audience: true,
        audienceUserIds: true,
        isPublished: true,
        publishedAt: true,
        _count: { select: { recipients: true } },
      },
    }),
    prisma.user.findMany({
      where: { isActive: true },
      orderBy: { username: "asc" },
      take: 500,
      select: { id: true, username: true, name: true, role: true },
    }),
    prisma.userNotification.count({
      where: { notificationId: id, readAt: { not: null } },
    }),
  ]);

  if (!notification) notFound();

  const audienceUserIds = Array.isArray(notification.audienceUserIds)
    ? notification.audienceUserIds
    : [];

  return (
    <div className="mx-auto w-full max-w-3xl">
      <AdminPageHeader
        eyebrow={
          notification.isPublished && notification.publishedAt
            ? `Published ${formatDateTime(notification.publishedAt)}`
            : "Draft"
        }
        title={notification.title}
        description={
          notification.isPublished
            ? `${notification._count.recipients} delivered · ${readCount} read`
            : "Not delivered yet — publish it when you are ready."
        }
        actions={
          <Link href="/admin/notifications" className="btn btn-ghost btn-sm">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back
          </Link>
        }
      />
      <div className="mt-8">
        <NotificationForm
          notificationId={notification.id}
          users={users}
          initialValues={{
            title: notification.title,
            message: notification.message,
            type: notification.type,
            linkUrl: notification.linkUrl ?? "",
            audience: notification.audience,
            audienceUserIds,
            isPublished: notification.isPublished,
          }}
        />
      </div>

      <section className="surface mt-6 border-red-500/15 p-6">
        <h2 className="text-sm font-semibold text-ink">Danger zone</h2>
        <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-subtle">
          Deleting removes this notification and its delivery records from every
          recipient&apos;s bell.
        </p>
        <div className="mt-4">
          <ConfirmActionButton
            action={deleteNotification}
            payload={{ id: notification.id }}
            label="Delete notification"
            confirmLabel="Confirm delete"
            successMessage="Notification deleted."
            redirectTo="/admin/notifications"
          />
        </div>
      </section>
    </div>
  );
}
