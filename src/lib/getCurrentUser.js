import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export const getCurrentUser = cache(async () => {
  const session = await auth();
  const user = session?.user;

  if (!user?.id) {
    return null;
  }

  // Read identity from the database, not the JWT: role changes (promotion to
  // ADMIN), profile edits and disabled accounts must apply without re-login.
  const record = await getPrisma().user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      image: true,
      role: true,
      isActive: true,
      sessionVersion: true,
    },
  });
  if (!record?.isActive) {
    return null;
  }

  // A password change or reset bumps the version, which revokes every JWT
  // minted before it.
  if ((record.sessionVersion ?? 0) !== (user.sessionVersion ?? 0)) {
    return null;
  }

  return {
    id: record.id,
    name: record.name,
    username: record.username,
    email: record.email,
    image: record.image,
    role: record.role,
  };
});

export async function requireUser(callbackUrl = "/") {
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  }

  return user;
}

export async function requireAdmin() {
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/admin")}`);
  }

  if (user.role !== "ADMIN") {
    redirect("/");
  }

  return user;
}
