import { cache } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/getCurrentUser";
import { getPrisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api-response";
import { buildAccess } from "./permissions";

const ADMIN_SELECT = {
  id: true,
  name: true,
  username: true,
  email: true,
  image: true,
  role: true,
  isActive: true,
  adminRole: {
    select: {
      id: true,
      key: true,
      name: true,
      permissions: { select: { key: true } },
    },
  },
};

export const getAdminUser = cache(async () => {
  const user = await getCurrentUser();
  if (!user) return null;

  const record = await getPrisma().user.findUnique({
    where: { id: user.id },
    select: ADMIN_SELECT,
  });

  const access = buildAccess(record);
  if (!access) return null;

  return { ...user, access };
});

export async function requireAdminPage(permission) {
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/admin")}`);
  }

  if (user.role !== "ADMIN") {
    redirect("/");
  }

  const admin = await getAdminUser();

  if (!admin) {
    redirect("/");
  }

  if (permission && !admin.access.has(permission)) {
    redirect("/admin");
  }

  return admin;
}

export async function requireAdminAction(permission) {
  const admin = await getAdminUser();

  if (!admin) {
    throw new Error("Admin access required.");
  }

  if (permission && !admin.access.has(permission)) {
    throw new Error("You do not have permission for this action.");
  }

  return admin;
}

export async function authorizeAdmin(permission) {
  const user = await getCurrentUser();

  if (!user) {
    return {
      ok: false,
      response: jsonError("Sign in to continue.", 401, "UNAUTHORIZED"),
    };
  }

  const record = await getPrisma().user.findUnique({
    where: { id: user.id },
    select: ADMIN_SELECT,
  });

  const access = buildAccess(record);

  if (!access) {
    return {
      ok: false,
      response: jsonError("Admin access required.", 403, "FORBIDDEN"),
    };
  }

  if (permission && !access.has(permission)) {
    return {
      ok: false,
      response: jsonError(
        "You do not have permission for this action.",
        403,
        "FORBIDDEN",
      ),
    };
  }

  return { ok: true, admin: { ...user, access } };
}
