import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, MailCheck, MailWarning } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import { formatDate, formatDateTime } from "@/lib/format";
import AdminPageHeader from "../../_components/AdminPageHeader";
import StatusPill from "../../_components/StatusPill";
import UserForm from "../_components/UserForm";

export const metadata = {
  title: "Manage user",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function EditUserPage({ params }) {
  const admin = await requireAdminPage("users.manage");
  const { id } = await params;
  const prisma = getPrisma();

  const target = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      image: true,
      emailVerified: true,
      role: true,
      adminRoleId: true,
      isActive: true,
      createdAt: true,
      _count: {
        select: { watchlist: true, reviews: true, watchHistory: true },
      },
    },
  });

  if (!target) notFound();

  const canManageAdmins = admin.access.has("admins.manage");
  if (target.role === "ADMIN" && !canManageAdmins) {
    redirect("/admin/users");
  }

  const adminRoles = await prisma.adminRole.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div className="mx-auto w-full max-w-3xl">
      <AdminPageHeader
        eyebrow={`Joined ${formatDate(target.createdAt)}`}
        title={target.name || target.username}
        description={`@${target.username} · ${target.email}`}
        actions={
          <Link href="/admin/users" className="btn btn-ghost btn-sm">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to users
          </Link>
        }
      />

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <StatusPill label={target.role} />
        {target.isActive ? (
          <StatusPill label="Active" />
        ) : (
          <StatusPill label="Disabled" tone="red" />
        )}
        {target.emailVerified ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-emerald-300">
            <MailCheck className="h-3 w-3" aria-hidden="true" />
            Email verified {formatDateTime(target.emailVerified)}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-ink-subtle">
            <MailWarning className="h-3 w-3" aria-hidden="true" />
            Email unverified
          </span>
        )}
        <span className="text-xs text-ink-subtle">
          {target._count.watchlist} saves · {target._count.watchHistory} watched
          · {target._count.reviews} reviews
        </span>
      </div>

      <div className="mt-8">
        <UserForm
          userId={target.id}
          adminRoles={adminRoles}
          canManageAdmins={canManageAdmins}
          isSelf={target.id === admin.id}
          initialValues={{
            name: target.name ?? "",
            username: target.username,
            email: target.email,
            image: target.image ?? "",
            role: target.role,
            adminRoleId: target.adminRoleId ?? "",
            isActive: target.isActive,
          }}
        />
      </div>
    </div>
  );
}
