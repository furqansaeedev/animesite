import { connection } from "next/server";
import { getCurrentUser } from "@/lib/getCurrentUser";
import { getPrisma } from "@/lib/prisma";
import PublicNavbar from "./PublicNavbar";

export default async function PublicNavbarSession() {
  // Auth.js reads cookies and generates randomness for the session; both are
  // request-time only, so never let this render during prerendering.
  await connection();
  const user = await getCurrentUser();
  let unreadCount = 0;

  if (user) {
    try {
      unreadCount = await getPrisma().userNotification.count({
        where: {
          userId: user.id,
          readAt: null,
          notification: { isPublished: true },
        },
      });
    } catch (error) {
      console.error(
        "[navbar] unread notification count failed:",
        error instanceof Error ? error.message : "unknown error",
      );
    }
  }

  return <PublicNavbar user={user} unreadCount={unreadCount} />;
}
