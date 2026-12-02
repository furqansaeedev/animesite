import { connection } from "next/server";
import { requireAdminPage } from "@/lib/admin/guard";
import { ALL_PERMISSION_KEYS } from "@/lib/admin/permissions";
import { getPrisma } from "@/lib/prisma";
import AdminChrome from "./_components/AdminChrome";

export const metadata = {
  title: {
    default: "Admin",
    template: "%s · AIME Admin",
  },
  robots: {
    index: false,
    follow: false,
  },
};

// Admin is fully request-scoped (session, permissions); blocking is intended.
export const instant = false;

export default async function AdminLayout({ children }) {
  // Auth reads cookies; never prerender the admin shell at build time.
  await connection();
  const admin = await requireAdminPage();

  let pendingReviews = 0;
  let recentPending = [];

  try {
    const prisma = getPrisma();
    const [count, reviews] = await Promise.all([
      prisma.review.count({ where: { status: "PENDING" } }),
      prisma.review.findMany({
        where: { status: "PENDING" },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          rating: true,
          createdAt: true,
          user: { select: { username: true } },
          anime: { select: { title: true, slug: true } },
        },
      }),
    ]);

    pendingReviews = count;
    recentPending = reviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      createdAt: review.createdAt.toISOString(),
      username: review.user.username,
      animeTitle: review.anime.title,
      animeSlug: review.anime.slug,
    }));
  } catch (error) {
    console.error(
      "[admin] notification summary failed:",
      error instanceof Error ? error.message : "unknown error",
    );
  }

  const permissions = admin.access.isSuper
    ? ALL_PERMISSION_KEYS
    : [...admin.access.permissions];

  return (
    <AdminChrome
      admin={{
        name: admin.name,
        username: admin.username,
        email: admin.email,
        role: admin.role,
        adminRoleName:
          admin.access.adminRole?.name ??
          (admin.access.isSuper ? "Super admin" : null),
        permissions,
      }}
      pendingReviews={pendingReviews}
      recentPending={recentPending}
    >
      {children}
    </AdminChrome>
  );
}
