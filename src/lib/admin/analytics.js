import { getPrisma } from "@/lib/prisma";

const DAY = 24 * 60 * 60 * 1000;

export const ANALYTICS_RANGES = [7, 30, 90];

export function readAnalyticsRange(searchParams) {
  const raw = Number.parseInt(searchParams?.range ?? "30", 10);
  return ANALYTICS_RANGES.includes(raw) ? raw : 30;
}

function dayKey(date) {
  return date.toISOString().slice(0, 10);
}

export async function getAnalyticsData(days) {
  const prisma = getPrisma();
  const start = new Date(Date.now() - (days - 1) * DAY);
  start.setUTCHours(0, 0, 0, 0);

  const [
    dailyViews,
    topPaths,
    registrations,
    popular,
    mostWatched,
    completedProgress,
    totalProgress,
    watchSeconds,
  ] = await Promise.all([
    prisma.$queryRaw`
      SELECT date_trunc('day', "createdAt") AS day,
             count(*)::int AS views,
             count(DISTINCT "visitorId")::int AS visitors
      FROM "PageView"
      WHERE "createdAt" >= ${start}
      GROUP BY 1
      ORDER BY 1
    `,
    prisma.pageView.groupBy({
      by: ["path"],
      where: { createdAt: { gte: start } },
      _count: { _all: true },
      orderBy: { _count: { path: "desc" } },
      take: 8,
    }),
    prisma.user.findMany({
      where: { createdAt: { gte: start } },
      select: { createdAt: true },
    }),
    prisma.watchlist
      .groupBy({
        by: ["animeId"],
        where: { createdAt: { gte: start } },
        _count: { _all: true },
        orderBy: { _count: { animeId: "desc" } },
        take: 5,
      })
      .then(async (rows) => {
        if (!rows.length) return [];
        const anime = await prisma.anime.findMany({
          where: { id: { in: rows.map((row) => row.animeId) } },
          select: { id: true, title: true, slug: true },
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
        where: { watchedAt: { gte: start } },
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
    prisma.playbackProgress.count({
      where: { completed: true, updatedAt: { gte: start } },
    }),
    prisma.playbackProgress.count({ where: { updatedAt: { gte: start } } }),
    prisma.playbackProgress.aggregate({
      where: { updatedAt: { gte: start } },
      _sum: { positionSeconds: true },
    }),
  ]);

  const viewsByDay = new Map();
  for (const row of dailyViews) {
    const key =
      row.day instanceof Date ? dayKey(row.day) : String(row.day).slice(0, 10);
    viewsByDay.set(key, {
      views: Number(row.views ?? 0),
      visitors: Number(row.visitors ?? 0),
    });
  }

  const registrationsByDay = new Map();
  for (const user of registrations) {
    const key = dayKey(user.createdAt);
    registrationsByDay.set(key, (registrationsByDay.get(key) ?? 0) + 1);
  }

  const series = [];
  for (let index = 0; index < days; index += 1) {
    const date = new Date(start.getTime() + index * DAY);
    const key = dayKey(date);
    series.push({
      date: key,
      views: viewsByDay.get(key)?.views ?? 0,
      visitors: viewsByDay.get(key)?.visitors ?? 0,
      registrations: registrationsByDay.get(key) ?? 0,
    });
  }

  const totalViews = series.reduce((sum, entry) => sum + entry.views, 0);
  const totalVisitors = series.reduce((sum, entry) => sum + entry.visitors, 0);
  const totalRegistrations = registrations.length;
  const peakViews = Math.max(1, ...series.map((entry) => entry.views));

  return {
    days,
    start,
    series,
    peakViews,
    totals: {
      views: totalViews,
      visitors: totalVisitors,
      registrations: totalRegistrations,
      watchSeconds: watchSeconds._sum.positionSeconds ?? 0,
    },
    topPaths: topPaths.map((row) => ({
      path: row.path,
      count: row._count._all,
    })),
    popular,
    mostWatched,
    engagement: {
      completed: completedProgress,
      total: totalProgress,
      rate:
        totalProgress > 0
          ? Math.round((completedProgress / totalProgress) * 100)
          : null,
    },
  };
}
