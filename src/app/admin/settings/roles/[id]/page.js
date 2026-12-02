import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";
import AdminPageHeader from "../../../_components/AdminPageHeader";
import RoleForm from "../../admins/_components/RoleForm";

export const metadata = {
  title: "Admin role",
};

const PERMISSION_LABELS = Object.fromEntries(
  ADMIN_PERMISSIONS.map((permission) => [permission.key, permission.label]),
);


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function AdminRolePage({ params }) {
  await requireAdminPage("admins.manage");
  const { id } = await params;

  const role = await getPrisma().adminRole.findUnique({
    where: { id },
    select: {
      id: true,
      key: true,
      name: true,
      description: true,
      isSystem: true,
      permissions: { select: { key: true } },
      _count: { select: { users: true } },
    },
  });

  if (!role) {
    notFound();
  }

  const permissionKeys = role.permissions.map((permission) => permission.key);

  return (
    <div className="mx-auto w-full max-w-4xl">
      <AdminPageHeader
        eyebrow="Admin settings"
        title={role.isSystem ? role.name : `Edit ${role.name}`}
        description={
          role.isSystem
            ? "This is a system role and cannot be modified or deleted."
            : `${role._count.users} admin${
                role._count.users === 1 ? "" : "s"
              } currently use this role.`
        }
        actions={
          <Link href="/admin/settings/admins" className="btn btn-ghost">
            Back to admin settings
          </Link>
        }
      />

      {role.isSystem ? (
        <div className="mt-8 space-y-4">
          <div className="rounded-xl border border-gold-500/25 bg-gold-500/5 px-4 py-3 text-sm leading-relaxed text-gold-100/90">
            <ShieldCheck
              className="mr-2 inline h-4 w-4 -translate-y-0.5"
              aria-hidden="true"
            />
            System roles are managed by AIME and are read-only.
          </div>
          <section className="surface p-6">
            <p className="text-sm text-ink-muted">
              Key <span className="text-ink">{role.key}</span>
              {role.description ? ` · ${role.description}` : ""}
            </p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {permissionKeys.map((key) => (
                <li
                  key={key}
                  className="rounded-lg border border-white/10 bg-night-900/50 px-3 py-2 text-sm text-ink-muted"
                >
                  {PERMISSION_LABELS[key] ?? key}
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : (
        <div className="mt-8">
          <RoleForm
            roleId={role.id}
            initialValues={{
              name: role.name,
              key: role.key,
              description: role.description ?? "",
              permissionKeys,
            }}
          />
        </div>
      )}
    </div>
  );
}
