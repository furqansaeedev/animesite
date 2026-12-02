"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma";
import { requireAdminAction } from "@/lib/admin/guard";
import { logAdminActivity } from "@/lib/admin/activity";
import { userUpdateSchema } from "@/lib/validation/admin";

export async function updateUser({ id, values }) {
  let admin;
  try {
    admin = await requireAdminAction("users.manage");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  const parsed = userUpdateSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the user details." };
  }

  const data = parsed.data;
  const prisma = getPrisma();

  const target = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      role: true,
      adminRoleId: true,
      isActive: true,
    },
  });

  if (!target) return { error: "That user no longer exists." };

  const nextRole = data.role ?? target.role;
  const nextActive = data.isActive ?? target.isActive;
  const nextAdminRoleId =
    data.adminRoleId !== undefined ? data.adminRoleId : target.adminRoleId;

  if (id === admin.id) {
    if (nextRole !== "ADMIN") {
      return { error: "You cannot remove your own admin access." };
    }
    if (!nextActive) {
      return { error: "You cannot deactivate your own account." };
    }
    if (nextAdminRoleId !== target.adminRoleId) {
      return {
        error: "You cannot change your own admin role assignment.",
      };
    }
  }

  const touchesAdmin = target.role === "ADMIN" || nextRole === "ADMIN";
  if (touchesAdmin && !admin.access.has("admins.manage")) {
    return {
      error:
        "You need the “Manage admin accounts” permission to modify admin users.",
    };
  }

  if (nextRole === "ADMIN" && nextAdminRoleId) {
    const role = await prisma.adminRole.findUnique({
      where: { id: nextAdminRoleId },
      select: { id: true },
    });
    if (!role) return { error: "That admin role no longer exists." };
  }

  const payload = {
    role: nextRole,
    isActive: nextActive,
    adminRoleId: nextRole === "ADMIN" ? nextAdminRoleId : null,
  };
  const changed = ["role", "isActive", "adminRoleId"];

  if (data.name !== undefined) {
    payload.name = data.name;
    changed.push("name");
  }
  if (data.username !== undefined) {
    payload.username = data.username;
    changed.push("username");
  }
  if (data.email !== undefined) {
    payload.email = data.email.toLowerCase();
    changed.push("email");
  }
  if (data.image !== undefined) {
    payload.image = data.image;
    changed.push("image");
  }

  try {
    await prisma.user.update({ where: { id }, data: payload });
  } catch (error) {
    if (error?.code === "P2002") {
      return { error: "That username or email is already in use." };
    }
    console.error(
      "[admin] user update failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not update this user. Try again." };
  }

  await logAdminActivity({
    adminId: admin.id,
    action: "user.updated",
    entityType: "User",
    entityId: id,
    metadata: {
      changed,
      role: nextRole,
      isActive: nextActive,
    },
  });

  revalidatePath("/admin/users");
  return { ok: true, id };
}
