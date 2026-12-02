import Link from "next/link";
import { KeyRound, Pencil, Plus, ShieldCheck, Users } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import {
  ADMIN_PERMISSIONS,
  ensureAdminPermissions,
} from "@/lib/admin/permissions";
import AdminPageHeader from "../../_components/AdminPageHeader";
import ConfirmActionButton from "../../_components/ConfirmActionButton";
import EmptyPanel from "../../_components/EmptyPanel";
import StatusPill from "../../_components/StatusPill";
import AdminRoleSelect from "./_components/AdminRoleSelect";
import { deleteAdminRole } from "./actions";

export const metadata = {
  title: "Admin settings",
};

const PERMISSION_LABELS = Object.fromEntries(
  ADMIN_PERMISSIONS.map((permission) => [permission.key, permission.label]),
);


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function AdminSettingsPage() {
  const currentAdmin = await requireAdminPage("admins.manage");
  const prisma = getPrisma();
  await ensureAdminPermissions(prisma);

  const [admins, roles] = await Promise.all([
    prisma.user.findMany({
      where: { role: "ADMIN" },
      orderBy: [{ adminRoleId: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        image: true,
        isActive: true,
        emailVerified: true,
        adminRole: { select: { id: true, name: true } },
      },
    }),
    prisma.adminRole.findMany({
      orderBy: [{ isSystem: "desc" }, { name: "asc" }],
      select: {
        id: true,
        key: true,
        name: true,
        description: true,
        isSystem: true,
        permissions: { select: { key: true } },
        _count: { select: { users: true } },
      },
    }),
  ]);

  return (
    <div className="mx-auto w-full max-w-6xl">
      <AdminPageHeader
        eyebrow="System"
        title="Admin settings"
        description="Admin accounts, roles and the permissions each role grants. Permissions are enforced server-side."
        actions={
          <Link href="/admin/settings/roles/new" className="btn btn-gold">
            <Plus className="h-4 w-4" aria-hidden="true" />
            New role
          </Link>
        }
      />

      <div className="mt-6 rounded-xl border border-sky-500/20 bg-sky-500/5 px-4 py-3 text-sm leading-relaxed text-sky-100/90">
        <ShieldCheck
          className="mr-2 inline h-4 w-4 -translate-y-0.5"
          aria-hidden="true"
        />
        Admin accounts without a role are super admins and can access every
        feature. To promote a regular account, open their profile from{" "}
        <Link
          href="/admin/users"
          className="font-semibold text-sky-200 underline decoration-sky-400/40 underline-offset-2"
        >
          Users
        </Link>
        .
      </div>

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-ink">
            Admin accounts
          </h2>
          <span className="text-xs text-ink-subtle">
            {admins.length} total
          </span>
        </div>

        {admins.length ? (
          <ol className="mt-4 divide-y divide-white/5">
            {admins.map((account) => (
              <li
                key={account.id}
                className="flex flex-wrap items-center gap-4 py-4"
              >
                {account.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={account.image}
                    alt=""
                    className="h-10 w-10 shrink-0 rounded-full border border-white/10 object-cover"
                  />
                ) : (
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-gold-500/25 bg-gold-500/10 text-sm font-semibold text-gold-200">
                    {(account.name || account.username)
                      .slice(0, 1)
                      .toUpperCase()}
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/users/${account.id}`}
                      className="truncate text-sm font-medium text-ink transition hover:text-gold-200"
                    >
                      {account.name || account.username}
                    </Link>
                    <span className="truncate text-xs text-ink-subtle">
                      @{account.username}
                    </span>
                    {account.id === currentAdmin.id ? (
                      <StatusPill label="You" tone="gold" />
                    ) : null}
                    {account.adminRole ? (
                      <StatusPill label={account.adminRole.name} tone="sky" />
                    ) : (
                      <StatusPill label="Super admin" tone="gold" />
                    )}
                    {!account.isActive ? (
                      <StatusPill label="Disabled" tone="red" />
                    ) : null}
                    {account.emailVerified ? (
                      <StatusPill label="Email verified" tone="green" />
                    ) : (
                      <StatusPill label="Email unverified" tone="muted" />
                    )}
                  </div>
                  <p className="mt-1 truncate text-xs text-ink-subtle">
                    {account.email}
                  </p>
                </div>

                <AdminRoleSelect
                  userId={account.id}
                  currentRoleId={account.adminRole?.id ?? null}
                  roles={roles.map((role) => ({
                    id: role.id,
                    name: role.name,
                  }))}
                  isSelf={account.id === currentAdmin.id}
                />
              </li>
            ))}
          </ol>
        ) : (
          <div className="mt-4">
            <EmptyPanel
              icon={Users}
              title="No admin accounts"
              description="Promote a user to admin from the Users section to get started."
            />
          </div>
        )}
      </section>

      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-ink">Roles</h2>
          <span className="text-xs text-ink-subtle">{roles.length} total</span>
        </div>

        {roles.length ? (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {roles.map((role) => {
              const labels = role.permissions.map(
                (permission) =>
                  PERMISSION_LABELS[permission.key] ?? permission.key,
              );
              const preview = labels.slice(0, 3).join(", ");
              const extra = labels.length - 3;

              return (
                <article key={role.id} className="surface flex flex-col p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-semibold text-ink">
                      {role.name}
                    </h3>
                    <StatusPill label={role.key} tone="muted" />
                    {role.isSystem ? (
                      <StatusPill label="System" tone="gold" />
                    ) : null}
                  </div>
                  {role.description ? (
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                      {role.description}
                    </p>
                  ) : null}

                  <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-ink-subtle">
                    <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                    {role.permissions.length} permission
                    {role.permissions.length === 1 ? "" : "s"}
                    {labels.length ? ` · ${preview}${extra > 0 ? ` +${extra}` : ""}` : ""}
                  </p>
                  <p className="mt-1 text-xs text-ink-subtle">
                    {role._count.users} assigned admin
                    {role._count.users === 1 ? "" : "s"}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/5 pt-4">
                    <Link
                      href={`/admin/settings/roles/${role.id}`}
                      className="btn btn-outline btn-sm"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      {role.isSystem ? "View" : "Edit"}
                    </Link>
                    {!role.isSystem ? (
                      <ConfirmActionButton
                        action={deleteAdminRole}
                        payload={{ id: role.id }}
                        label="Delete"
                        confirmLabel="Delete role"
                        successMessage="Role deleted."
                        description={`${role._count.users} assigned`}
                      />
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-4">
            <EmptyPanel
              icon={ShieldCheck}
              title="No custom roles yet"
              description="Create a role to grant a focused set of admin permissions."
            >
              <Link href="/admin/settings/roles/new" className="btn btn-gold btn-sm">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                New role
              </Link>
            </EmptyPanel>
          </div>
        )}
      </section>
    </div>
  );
}
