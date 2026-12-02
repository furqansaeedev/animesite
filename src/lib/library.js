import { animeCardSelect } from "@/lib/catalog";
import { getPagination, getPaginationMeta } from "@/lib/pagination";

const clampPage = (page, pageSize, total) =>
  Math.min(page, Math.max(1, Math.ceil(total / pageSize)));

const historyEpisodeSelect = {
  id: true,
  number: true,
  title: true,
  thumbnailUrl: true,
  durationSeconds: true,
  anime: {
    select: {
      id: true,
      slug: true,
      title: true,
      posterUrl: true,
      bannerUrl: true,
      thumbnailUrl: true,
    },
  },
};

export async function getEpisodeProgress(prisma, userId, episodeId) {
  return prisma.playbackProgress.findUnique({
    where: { userId_episodeId: { userId, episodeId } },
    select: {
      positionSeconds: true,
      durationSeconds: true,
      completed: true,
    },
  });
}

export async function getWatchlistPage(prisma, userId, searchParams) {
  const { page, pageSize } = getPagination(searchParams);
  const where = { userId, anime: { isPublished: true } };

  const total = await prisma.watchlist.count({ where });
  const resolvedPage = clampPage(page, pageSize, total);

  const entries = total
    ? await prisma.watchlist.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (resolvedPage - 1) * pageSize,
        take: pageSize,
        select: { anime: { select: animeCardSelect } },
      })
    : [];

  return {
    items: entries.map((entry) => entry.anime),
    pagination: getPaginationMeta({ page: resolvedPage, pageSize, total }),
  };
}

export async function getHistoryPage(prisma, userId, searchParams) {
  const { page, pageSize } = getPagination(searchParams);
  const where = { userId, episode: { anime: { isPublished: true } } };

  const total = await prisma.watchHistory.count({ where });
  const resolvedPage = clampPage(page, pageSize, total);

  const entries = total
    ? await prisma.watchHistory.findMany({
        where,
        orderBy: { watchedAt: "desc" },
        skip: (resolvedPage - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          watchedAt: true,
          episode: { select: historyEpisodeSelect },
        },
      })
    : [];

  const episodeIds = entries.map((entry) => entry.episode.id);
  const progressRows = episodeIds.length
    ? await prisma.playbackProgress.findMany({
        where: { userId, episodeId: { in: episodeIds } },
        select: {
          episodeId: true,
          positionSeconds: true,
          durationSeconds: true,
          completed: true,
        },
      })
    : [];
  const progressByEpisode = new Map(
    progressRows.map((row) => [row.episodeId, row]),
  );

  return {
    items: entries.map((entry) => ({
      ...entry,
      progress: progressByEpisode.get(entry.episode.id) ?? null,
    })),
    pagination: getPaginationMeta({ page: resolvedPage, pageSize, total }),
  };
}

export async function getProfileOverview(prisma, userId) {
  const [
    account,
    watchlistCount,
    watchedCount,
    completedCount,
    inProgressCount,
    progressTotals,
    recent,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        username: true,
        name: true,
        email: true,
        image: true,
        role: true,
        createdAt: true,
      },
    }),
    prisma.watchlist.count({ where: { userId } }),
    prisma.watchHistory.count({ where: { userId } }),
    prisma.playbackProgress.count({ where: { userId, completed: true } }),
    prisma.playbackProgress.count({
      where: { userId, completed: false, positionSeconds: { gt: 0 } },
    }),
    prisma.playbackProgress.aggregate({
      where: { userId },
      _sum: { positionSeconds: true },
    }),
    prisma.watchHistory.findMany({
      where: { userId },
      orderBy: { watchedAt: "desc" },
      take: 5,
      select: {
        id: true,
        watchedAt: true,
        episode: { select: historyEpisodeSelect },
      },
    }),
  ]);

  return {
    account,
    stats: {
      watchlist: watchlistCount,
      watched: watchedCount,
      completed: completedCount,
      inProgress: inProgressCount,
      watchSeconds: progressTotals._sum.positionSeconds ?? 0,
    },
    recent,
  };
}
