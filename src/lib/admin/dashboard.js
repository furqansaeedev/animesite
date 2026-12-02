import { getPrisma } from "@/lib/prisma";
import { isMailConfigured } from "@/lib/mailer";

const DAY = 24 * 60 * 60 * 1000;

export async function getDashboardData() {
  const prisma = getPrisma();
  const now = new Date();
  const since30 = new Date(now.getTime() - 29 * DAY);

  const [
    animeCount,
    publishedAnime,
    episodeCount,
    publishedEpisodes,
    userCount,
    newUsers30,
    reviewCount,
    pendingReviews,
    mediaCount,
    activity,
    popular,
    mostWatched,
    uniqueVisitors,
    pageViews30,
    settings,
    databaseOk,
  ] = await Promise.all([
    prisma.anime.count(),
    prisma.anime.count({ where: { isPublished: true } }),
    prisma.episode.count(),
    prisma.episode.count({ where: { isPublished: true } }),
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: since30 } } }),
    prisma.review.count(),
    prisma.review.count({ where: { status: "PENDING" } }),
    prisma.mediaAsset.count(),
    prisma.adminActivityLog.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        action: true,
        entityType: true,
        entityId: true,
        createdAt: true,
        admin: { select: { username: true } },
      },
    }),
    prisma.watchlist
      .groupBy({
        by: ["animeId"],
        where: { createdAt: { gte: since30 } },
        _count: { _all: true },
        orderBy: { _count: { animeId: "desc" } },
        take: 5,
      })
      .then(async (rows) => {
        if (!rows.length) return [];
        const anime = await prisma.anime.findMany({
          where: { id: { in: rows.map((row) => row.animeId) } },
          select: { id: true, title: true, slug: true, posterUrl: true },
        });
        const byId = new Map(anime.map((item) => [item.id, item]));
        return rows
          .map((row) => {
            const item = byId.get(row.animeId);
            return item ? { ...item, count: row._count._all } : null;
          })
          .filter(Boolean);
      }),
    prisma.watchHistory
      .groupBy({
        by: ["episodeId"],
        where: { watchedAt: { gte: since30 } },
        _count: { _all: true },
        orderBy: { _count: { episodeId: "desc" } },
        take: 5,
      })
      .then(async (rows) => {
        if (!rows.length) return [];
        const episodes = await prisma.episode.findMany({
          where: { id: { in: rows.map((row) => row.episodeId) } },
          select: {
            id: true,
            number: true,
            title: true,
            anime: { select: { title: true, slug: true } },
          },
        });
        const byId = new Map(episodes.map((item) => [item.id, item]));
        return rows
          .map((row) => {
            const item = byId.get(row.episodeId);
            return item ? { ...item, count: row._count._all } : null;
          })
          .filter(Boolean);
      }),
    prisma.pageView
      .groupBy({
        by: ["visitorId"],
        where: { visitorId: { not: null }, createdAt: { gte: since30 } },
      })
      .then((rows) => rows.length),
    prisma.pageView.count({ where: { createdAt: { gte: since30 } } }),
    prisma.websiteSettings.findUnique({ where: { id: "default" } }),
    prisma
      .$queryRaw`SELECT 1`
      .then(() => true)
      .catch(() => false),
  ]);

  const imageLinks =
    animeCount +
    (await prisma.anime.count({ where: { bannerUrl: { not: null } } })) +
    (await prisma.episode.count({ where: { thumbnailUrl: { not: null } } }));

  return {
    counts: {
      anime: animeCount,
      publishedAnime,
      episodes: episodeCount,
      publishedEpisodes,
      users: userCount,
      newUsers30,
      reviews: reviewCount,
      pendingReviews,
      mediaAssets: mediaCount,
    },
    analytics: { uniqueVisitors, pageViews: pageViews30 },
    activity: activity.map((entry) => ({
      ...entry,
      createdAt: entry.createdAt.toISOString(),
      adminName: entry.admin?.username ?? "System",
    })),
    popular,
    mostWatched,
    system: {
      database: databaseOk,
      email: isMailConfigured(),
      videoSources: mediaCount,
      imageLinks,
      maintenanceMode: settings?.maintenanceMode ?? false,
    },
  };
}
