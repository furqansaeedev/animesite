"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma";
import { requireAdminAction } from "@/lib/admin/guard";
import { logAdminActivity } from "@/lib/admin/activity";
import { ensureAdminPermissions } from "@/lib/admin/permissions";
import { adminRolePayloadSchema } from "@/lib/validation/admin";

function slugify(value) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

async function findAvailableKey(prisma, base, excludeId) {
  const root = base || "role";
  let candidate = root;
  let suffix = 2;

  while (
    await prisma.adminRole.findFirst({
      where: {
        key: candidate,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
      select: { id: true },
    })
  ) {
    candidate = `${root.slice(0, 54)}-${suffix}`;
    suffix += 1;
  }

  return candidate;
}

export async function saveAdminRole({ id = null, values }) {
  let admin;
  try {
    admin = await requireAdminAction("admins.manage");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  const parsed = adminRolePayloadSchema.safeParse(values);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the role details.",
    };
  }

  const { name, key, description } = parsed.data;
  const permissionKeys = Array.from(new Set(parsed.data.permissionKeys));
  const prisma = getPrisma();
  await ensureAdminPermissions(prisma);

  const existing = id
    ? await prisma.adminRole.findUnique({
        where: { id },
        select: { id: true, key: true, isSystem: true },
      })
    : null;

  if (id && !existing) {
    return { error: "That role no longer exists." };
  }
  if (existing?.isSystem) {
    return { error: "System roles cannot be edited." };
  }

  let finalKey;
  if (key) {
    const clash = await prisma.adminRole.findFirst({
      where: { key, ...(id ? { NOT: { id } } : {}) },
      select: { id: true },
    });
    if (clash) {
      return { error: "That role key is already in use." };
    }
    finalKey = key;
  } else if (existing) {
    finalKey = existing.key;
  } else {
    finalKey = await findAvailableKey(prisma, slugify(name));
  }

  try {
    let roleId = id;

    if (id) {
      await prisma.adminRole.update({
        where: { id },
        data: {
          name,
          key: finalKey,
          description,
          permissions: { set: permissionKeys.map((permission) => ({
            key: permission,
          })) },
        },
      });
    } else {
      const created = await prisma.adminRole.create({
        data: {
          name,
          key: finalKey,
          description,
          permissions: {
            connect: permissionKeys.map((permission) => ({ key: permission })),
          },
        },
        select: { id: true },
      });
      roleId = created.id;
    }

    await logAdminActivity({
      adminId: admin.id,
      action: id ? "adminRole.updated" : "adminRole.created",
      entityType: "AdminRole",
      entityId: roleId,
      metadata: { key: finalKey, permissionCount: permissionKeys.length },
    });

    revalidatePath("/admin/settings/admins");
    return { ok: true, id: roleId };
  } catch (error) {
    if (error?.code === "P2002") {
      return { error: "That role key is already in use." };
    }
    console.error(
      "[admin] role save failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not save this role. Try again." };
  }
}

export async function deleteAdminRole({ id }) {
  let admin;
  try {
    admin = await requireAdminAction("admins.manage");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  const prisma = getPrisma();
  const role = await prisma.adminRole.findUnique({
    where: { id },
    select: { id: true, name: true, isSystem: true, _count: { select: { users: true } } },
  });

  if (!role) {
    return { error: "That role no longer exists." };
  }
  if (role.isSystem) {
    return { error: "System roles cannot be deleted." };
  }
  if (role._count.users > 0) {
    return {
      error: `“${role.name}” is assigned to ${role._count.users} admin${
        role._count.users === 1 ? "" : "s"
      }. Reassign them before deleting it.`,
    };
  }

  try {
    await prisma.adminRole.delete({ where: { id } });
  } catch (error) {
    console.error(
      "[admin] role delete failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not delete this role. Try again." };
  }

  await logAdminActivity({
    adminId: admin.id,
    action: "adminRole.deleted",
    entityType: "AdminRole",
    entityId: id,
    metadata: { name: role.name },
  });

  revalidatePath("/admin/settings/admins");
  return { ok: true };
}

export async function assignAdminRole({ userId, adminRoleId = null }) {
  let admin;
  try {
    admin = await requireAdminAction("admins.manage");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  if (userId === admin.id) {
    return { error: "You cannot change your own admin role." };
  }

  if (adminRoleId) {
    const role = await getPrisma().adminRole.findUnique({
      where: { id: adminRoleId },
      select: { id: true },
    });
    if (!role) {
      return { error: "That admin role no longer exists." };
    }
  }

  const target = await getPrisma().user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, adminRoleId: true },
  });

  if (!target) {
    return { error: "That account no longer exists." };
  }
  if (target.role !== "ADMIN") {
    return { error: "Only admin accounts can be assigned an admin role." };
  }

  try {
    await getPrisma().user.update({
      where: { id: userId },
      data: { adminRoleId },
    });
  } catch (error) {
    console.error(
      "[admin] role assignment failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not update this account. Try again." };
  }

  await logAdminActivity({
    adminId: admin.id,
    action: "user.adminRoleChanged",
    entityType: "User",
    entityId: userId,
    metadata: { adminRoleId: adminRoleId ?? null },
  });

  revalidatePath("/admin/settings/admins");
  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);
  return { ok: true };
}
