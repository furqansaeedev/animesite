import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import AdminPageHeader from "../../_components/AdminPageHeader";
import NotificationForm from "../_components/NotificationForm";

export const metadata = {
  title: "New notification",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function NewNotificationPage() {
  await requireAdminPage("notifications.manage");
  const users = await getPrisma().user.findMany({
    where: { isActive: true },
    orderBy: { username: "asc" },
    take: 500,
    select: { id: true, username: true, name: true, role: true },
  });

  return (
    <div className="mx-auto w-full max-w-3xl">
      <AdminPageHeader
        eyebrow="Community"
        title="New notification"
        actions={
          <Link href="/admin/notifications" className="btn btn-ghost btn-sm">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to notifications
          </Link>
        }
      />
      <div className="mt-8">
        <NotificationForm
          users={users}
          initialValues={{
            title: "",
            message: "",
            type: "ANNOUNCEMENT",
            linkUrl: "",
            audience: "ALL",
            audienceUserIds: [],
            isPublished: false,
          }}
        />
      </div>
    </div>
  );
}
