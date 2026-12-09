import {
  ANIME_STATUSES,
  ANIME_TYPES,
  CATALOG_SORTS,
} from "@/lib/anime-meta";
import { getPagination, getPaginationMeta } from "@/lib/pagination";
import { getNextReleaseDate } from "@/lib/schedule";

export const animeCardSelect = {
  id: true,
  slug: true,
  title: true,
  type: true,
  status: true,
  releaseYear: true,
  rating: true,
  totalEpisodes: true,
  posterUrl: true,
  thumbnailUrl: true,
};

const episodeAnimeSelect = {
  id: true,
  slug: true,
  title: true,
  type: true,
  releaseYear: true,
  status: true,
  posterUrl: true,
  bannerUrl: true,
  thumbnailUrl: true,
};

function featuredAnimeSelect() {
  const now = new Date();

  return {
    ...animeCardSelect,
    nativeTitle: true,
    synopsis: true,
    bannerUrl: true,
    isFeatured: true,
    season: { select: { name: true, year: true, quarter: true } },
    genres: { select: { genre: { select: { name: true, slug: true } } } },
    // Newest released episode with a direct source, so the hero can offer
    // "Watch now" without a second round trip.
    episodes: {
      where: {
        isPublished: true,
        OR: [{ airDate: null }, { airDate: { lte: now } }],
        mediaAssets: {
          some: { isPublished: true, kind: { in: ["HLS", "MP4"] } },
        },
      },
      orderBy: { number: "desc" },
      take: 1,
      select: { number: true },
    },
  };
}

const ratingOrder = { rating: { sort: "desc", nulls: "last" } };

export function parseCatalogFilters(searchParams) {
  const rawType = searchParams.get("type");
  const rawStatus = searchParams.get("status");
  const rawSort = searchParams.get("sort");
  const rawYear = Number.parseInt(searchParams.get("year") ?? "", 10);

  return {
    q: (searchParams.get("q") ?? "").trim().slice(0, 80),
    genre: (searchParams.get("genre") ?? "").trim().slice(0, 80),
    year:
      Number.isFinite(rawYear) && rawYear >= 1900 && rawYear <= 2100
        ? rawYear
        : null,
    type: ANIME_TYPES.includes(rawType) ? rawType : "",
    status: ANIME_STATUSES.includes(rawStatus) ? rawStatus : "",
    sort: CATALOG_SORTS.includes(rawSort) ? rawSort : "popular",
  };
}

export function buildAnimeWhere(filters = {}) {
  const where = { isPublished: true };

  if (filters.q) {
    where.OR = [
      { title: { contains: filters.q, mode: "insensitive" } },
      { nativeTitle: { contains: filters.q, mode: "insensitive" } },
    ];
  }
  if (filters.genre) {
    where.genres = { some: { genre: { slug: filters.genre } } };
  }
  if (filters.year) {
    where.releaseYear = filters.year;
  }
  if (filters.type) {
    where.type = filters.type;
  }
  if (filters.status) {
    where.status = filters.status;
  }

  return where;
}

// Popularity is derived from real engagement signals because the catalog has
// no stored view counter: watchlist saves weigh most, then watches, then
// partial playback. When a window is supplied only recent activity counts.
const SCORE_WEIGHTS = { watchlist: 5, watch: 2, progress: 1 };

export async function getPopularityScores(
  prisma,
  { where = { isPublished: true }, since } = {},
) {
  const watchlistWhere = { anime: where };
  const historyWhere = { episode: { anime: where } };
  const progressWhere = { episode: { anime: where } };

  if (since) {
    watchlistWhere.createdAt = { gte: since };
    historyWhere.watchedAt = { gte: since };
    progressWhere.updatedAt = { gte: since };
  }

  const [watchlistGroups, historyGroups, progressGroups] = await Promise.all([
    prisma.watchlist.groupBy({
      by: ["animeId"],
      where: watchlistWhere,
      _count: { _all: true },
    }),
    prisma.watchHistory.groupBy({
      by: ["episodeId"],
      where: historyWhere,
      _count: { _all: true },
    }),
    prisma.playbackProgress.groupBy({
      by: ["episodeId"],
      where: progressWhere,
      _count: { _all: true },
    }),
  ]);

  const episodeIds = [
    ...new Set([
      ...historyGroups.map((group) => group.episodeId),
      ...progressGroups.map((group) => group.episodeId),
    ]),
  ];
  const episodes = episodeIds.length
    ? await prisma.episode.findMany({
        where: { id: { in: episodeIds } },
        select: { id: true, animeId: true },
      })
    : [];
  const animeByEpisode = new Map(
    episodes.map((episode) => [episode.id, episode.animeId]),
  );

  const scores = new Map();
  const addScore = (animeId, points) => {
    if (!animeId) return;
    scores.set(animeId, (scores.get(animeId) ?? 0) + points);
  };

  for (const group of watchlistGroups) {
    addScore(group.animeId, group._count._all * SCORE_WEIGHTS.watchlist);
  }
  for (const group of historyGroups) {
    addScore(
      animeByEpisode.get(group.episodeId),
      group._count._all * SCORE_WEIGHTS.watch,
    );
  }
  for (const group of progressGroups) {
    addScore(
      animeByEpisode.get(group.episodeId),
      group._count._all * SCORE_WEIGHTS.progress,
    );
  }

  return scores;
}

export async function getAnimeCardsByIds(prisma, ids) {
  if (!ids.length) return [];

  const items = await prisma.anime.findMany({
    where: { id: { in: ids } },
    select: animeCardSelect,
  });
  const byId = new Map(items.map((item) => [item.id, item]));

  return ids.map((id) => byId.get(id)).filter(Boolean);
}

export async function getRankedAnime(
  prisma,
  { where = { isPublished: true }, take = 10, since } = {},
) {
  const candidates = await prisma.anime.findMany({
    where,
    select: { id: true, title: true, rating: true, createdAt: true },
  });

  if (!candidates.length) return [];

  const scores = await getPopularityScores(prisma, { where, since });

  candidates.sort(
    (a, b) =>
      (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0) ||
      (b.rating ?? 0) - (a.rating ?? 0) ||
      b.createdAt.getTime() - a.createdAt.getTime() ||
      a.title.localeCompare(b.title),
  );

  return getAnimeCardsByIds(
    prisma,
    candidates.slice(0, take).map((candidate) => candidate.id),
  );
}

export async function queryAnimeList(
  prisma,
  searchParams,
  { lockedGenre, lockedQuery } = {},
) {
  const filters = parseCatalogFilters(searchParams);
  const q = lockedQuery ?? filters.q;
  const where = buildAnimeWhere({
    ...filters,
    q,
    genre: lockedGenre ?? filters.genre,
  });
  const { page, pageSize } = getPagination(searchParams);

  // An out-of-range ?page= clamps to the last real page instead of showing
  // the catalog as empty.
  const clampPage = (total) =>
    Math.min(page, Math.max(1, Math.ceil(total / pageSize)));

  let items;
  let total;
  let resolvedPage;

  if (filters.sort === "popular") {
    const candidates = await prisma.anime.findMany({
      where,
      select: { id: true, title: true, rating: true, createdAt: true },
    });
    const scores = candidates.length
      ? await getPopularityScores(prisma, { where })
      : new Map();

    candidates.sort(
      (a, b) =>
        (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0) ||
        (b.rating ?? 0) - (a.rating ?? 0) ||
        b.createdAt.getTime() - a.createdAt.getTime() ||
        a.title.localeCompare(b.title),
    );

    total = candidates.length;
    resolvedPage = clampPage(total);
    const skip = (resolvedPage - 1) * pageSize;
    items = await getAnimeCardsByIds(
      prisma,
      candidates.slice(skip, skip + pageSize).map((candidate) => candidate.id),
    );
  } else {
    const orderBy =
      filters.sort === "rating"
        ? [ratingOrder, { title: "asc" }]
        : filters.sort === "newest"
          ? [{ createdAt: "desc" }]
          : [{ title: "asc" }];

    total = await prisma.anime.count({ where });
    resolvedPage = clampPage(total);
    items = await prisma.anime.findMany({
      where,
      orderBy,
      skip: (resolvedPage - 1) * pageSize,
      take: pageSize,
      select: animeCardSelect,
    });
  }

  return {
    filters: { ...filters, q, genre: lockedGenre ?? filters.genre },
    items,
    pagination: getPaginationMeta({ page: resolvedPage, pageSize, total }),
  };
}

export async function getGenreOptions(prisma) {
  const [genres, counts] = await Promise.all([
    prisma.genre.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true, description: true },
    }),
    prisma.animeGenre.groupBy({
      by: ["genreId"],
      where: { anime: { isPublished: true } },
      _count: { _all: true },
    }),
  ]);

  const countByGenre = new Map(
    counts.map((row) => [row.genreId, row._count._all]),
  );

  return genres.map((genre) => ({
    ...genre,
    animeCount: countByGenre.get(genre.id) ?? 0,
  }));
}

export async function getReleaseYearOptions(prisma) {
  const rows = await prisma.anime.groupBy({
    by: ["releaseYear"],
    where: { isPublished: true, releaseYear: { not: null } },
    orderBy: { releaseYear: "desc" },
  });

  return rows.map((row) => row.releaseYear).filter((year) => year != null);
}

export async function getCurrentSeason(prisma) {
  const current = await prisma.season.findFirst({
    where: { isCurrent: true },
    orderBy: { startsAt: "desc" },
    select: { id: true, name: true, year: true, quarter: true, isCurrent: true },
  });
  if (current) return current;

  const now = new Date();
  const month = now.getUTCMonth();
  const quarter =
    month < 3 ? "WINTER" : month < 6 ? "SPRING" : month < 9 ? "SUMMER" : "FALL";

  return prisma.season.findUnique({
    where: { year_quarter: { year: now.getUTCFullYear(), quarter } },
    select: { id: true, name: true, year: true, quarter: true, isCurrent: true },
  });
}

export async function getSeasonalAnime(prisma, take = 10) {
  const season = await getCurrentSeason(prisma);
  if (!season) return { season: null, items: [] };

  const items = await prisma.anime.findMany({
    where: { isPublished: true, seasonId: season.id },
    orderBy: [ratingOrder, { createdAt: "desc" }],
    take,
    select: animeCardSelect,
  });

  return { season, items };
}

export async function getFeaturedAnime(prisma, take = 5) {
  return prisma.anime.findMany({
    where: { isPublished: true, isFeatured: true },
    orderBy: [ratingOrder, { updatedAt: "desc" }],
    take,
    select: featuredAnimeSelect(),
  });
}

export async function getLatestAnime(prisma, take = 10) {
  return prisma.anime.findMany({
    where: { isPublished: true },
    orderBy: { createdAt: "desc" },
    take,
    select: animeCardSelect,
  });
}

export async function getTopRatedAnime(prisma, take = 10) {
  return prisma.anime.findMany({
    where: { isPublished: true, rating: { not: null } },
    orderBy: [ratingOrder, { title: "asc" }],
    take,
    select: animeCardSelect,
  });
}

export async function getRecentEpisodes(prisma, take = 8) {
  return prisma.episode.findMany({
    where: {
      isPublished: true,
      airDate: { not: null, lte: new Date() },
      anime: { isPublished: true },
    },
    orderBy: { airDate: "desc" },
    take,
    select: {
      id: true,
      number: true,
      title: true,
      airDate: true,
      thumbnailUrl: true,
      durationSeconds: true,
      anime: { select: episodeAnimeSelect },
    },
  });
}

const scheduleCardSelect = {
  id: true,
  slug: true,
  title: true,
  type: true,
  status: true,
  releaseYear: true,
  totalEpisodes: true,
  posterUrl: true,
  thumbnailUrl: true,
  languages: true,
};

export async function getScheduleBoard(prisma) {
  const now = new Date();
  const [ongoingRows, upcomingRows] = await Promise.all([
    prisma.anime.findMany({
      where: { isPublished: true, status: "ONGOING" },
      orderBy: { title: "asc" },
      select: {
        ...scheduleCardSelect,
        season: { select: { name: true, year: true, quarter: true } },
        releaseSchedule: {
          select: {
            dayOfWeek: true,
            releaseTime: true,
            timezone: true,
            nextEpisodeNumber: true,
            isActive: true,
          },
        },
      },
    }),
    prisma.anime.findMany({
      where: { isPublished: true, status: "UPCOMING" },
      orderBy: [{ releaseYear: "asc" }, { title: "asc" }],
      select: {
        ...scheduleCardSelect,
        season: {
          select: { name: true, year: true, quarter: true, startsAt: true },
        },
      },
    }),
  ]);

  const ongoing = ongoingRows
    .map(({ releaseSchedule, ...anime }) => {
      const slot = releaseSchedule?.isActive === false ? null : releaseSchedule;
      const nextAirAt = slot ? getNextReleaseDate(slot, now) : null;

      return {
        ...anime,
        schedule: slot
          ? {
              dayOfWeek: slot.dayOfWeek,
              releaseTime: slot.releaseTime,
              timezone: slot.timezone,
              nextEpisodeNumber: slot.nextEpisodeNumber,
            }
          : null,
        nextAirAt: nextAirAt ? nextAirAt.toISOString() : null,
      };
    })
    .sort((a, b) => {
      if (!a.nextAirAt && !b.nextAirAt) return a.title.localeCompare(b.title);
      if (!a.nextAirAt) return 1;
      if (!b.nextAirAt) return -1;
      return a.nextAirAt.localeCompare(b.nextAirAt);
    });

  const upcoming = upcomingRows.map(({ season, ...anime }) => ({
    ...anime,
    season: season
      ? { name: season.name, year: season.year, quarter: season.quarter }
      : null,
    nextAirAt: season?.startsAt ? season.startsAt.toISOString() : null,
  }));

  return { ongoing, upcoming };
}

export async function getGenreSections(
  prisma,
  { genreLimit = 6, animeLimit = 6 } = {},
) {
  const genres = await getGenreOptions(prisma);
  const activeGenres = genres
    .filter((genre) => genre.animeCount > 0)
    .sort((a, b) => b.animeCount - a.animeCount || a.name.localeCompare(b.name))
    .slice(0, genreLimit);

  const sections = await Promise.all(
    activeGenres.map(async (genre) => ({
      genre,
      items: await prisma.anime.findMany({
        where: { isPublished: true, genres: { some: { genreId: genre.id } } },
        orderBy: [ratingOrder, { title: "asc" }],
        take: animeLimit,
        select: animeCardSelect,
      }),
    })),
  );

  return sections.filter((section) => section.items.length > 0);
}

export async function getRecommendedAnime(prisma, { userId, take = 10 } = {}) {
  if (!userId) {
    const { items } = await getSeasonalAnime(prisma, take);
    if (items.length) return items;
    return getTopRatedAnime(prisma, take);
  }

  const [watchlist, history] = await Promise.all([
    prisma.watchlist.findMany({
      where: { userId },
      select: { animeId: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.watchHistory.findMany({
      where: { userId },
      select: { episode: { select: { animeId: true } } },
      orderBy: { watchedAt: "desc" },
      take: 50,
    }),
  ]);

  const seenIds = [
    ...new Set([
      ...watchlist.map((entry) => entry.animeId),
      ...history.map((entry) => entry.episode.animeId),
    ]),
  ];

  const genreGroups = seenIds.length
    ? await prisma.animeGenre.groupBy({
        by: ["genreId"],
        where: { animeId: { in: seenIds } },
        _count: { _all: true },
        orderBy: { _count: { genreId: "desc" } },
        take: 3,
      })
    : [];

  const genreIds = genreGroups.map((group) => group.genreId);
  const items = genreIds.length
    ? await prisma.anime.findMany({
        where: {
          isPublished: true,
          id: { notIn: seenIds },
          genres: { some: { genreId: { in: genreIds } } },
        },
        orderBy: [ratingOrder, { createdAt: "desc" }],
        take,
        select: animeCardSelect,
      })
    : [];

  if (items.length >= take) return items;

  const fill = await prisma.anime.findMany({
    where: {
      isPublished: true,
      rating: { not: null },
      id: { notIn: [...seenIds, ...items.map((item) => item.id)] },
    },
    orderBy: [ratingOrder, { createdAt: "desc" }],
    take: take - items.length,
    select: animeCardSelect,
  });

  return [...items, ...fill];
}

export async function getContinueWatching(prisma, userId, take = 6) {
  return prisma.playbackProgress.findMany({
    where: {
      userId,
      completed: false,
      positionSeconds: { gt: 0 },
      episode: { anime: { isPublished: true } },
    },
    orderBy: { updatedAt: "desc" },
    take,
    select: {
      id: true,
      positionSeconds: true,
      durationSeconds: true,
      updatedAt: true,
      episode: {
        select: {
          number: true,
          title: true,
          thumbnailUrl: true,
          durationSeconds: true,
          anime: { select: episodeAnimeSelect },
        },
      },
    },
  });
}

export async function getAnimeDetails(prisma, slug) {
  const anime = await prisma.anime.findFirst({
    where: { slug, isPublished: true },
    select: {
      id: true,
      slug: true,
      title: true,
      nativeTitle: true,
      synopsis: true,
      type: true,
      status: true,
      releaseYear: true,
      studio: true,
      rating: true,
      totalEpisodes: true,
      posterUrl: true,
      bannerUrl: true,
      thumbnailUrl: true,
      isFeatured: true,
      createdAt: true,
      season: { select: { name: true, year: true, quarter: true } },
      genres: { select: { genre: { select: { id: true, name: true, slug: true } } } },
      episodes: {
        where: { isPublished: true },
        orderBy: { number: "asc" },
        select: {
          id: true,
          number: true,
          title: true,
          synopsis: true,
          thumbnailUrl: true,
          durationSeconds: true,
          airDate: true,
          mediaAssets: {
            where: { isPublished: true },
            select: { kind: true, quality: true, label: true },
          },
        },
      },
      releaseSchedule: {
        select: {
          dayOfWeek: true,
          releaseTime: true,
          timezone: true,
          nextEpisodeNumber: true,
          isActive: true,
        },
      },
    },
  });

  if (!anime) return null;

  const [outgoing, incoming] = await Promise.all([
    prisma.animeRelation.findMany({
      where: { fromAnimeId: anime.id, toAnime: { isPublished: true } },
      select: { type: true, toAnime: { select: animeCardSelect } },
    }),
    prisma.animeRelation.findMany({
      where: { toAnimeId: anime.id, fromAnime: { isPublished: true } },
      select: { type: true, fromAnime: { select: animeCardSelect } },
    }),
  ]);

  const relations = [];
  const relationIds = new Set();
  const addRelation = (type, relatedAnime) => {
    if (!relatedAnime || relationIds.has(relatedAnime.id)) return;
    relationIds.add(relatedAnime.id);
    relations.push({ type, anime: relatedAnime });
  };

  for (const relation of outgoing) {
    addRelation(relation.type, relation.toAnime);
  }
  for (const relation of incoming) {
    addRelation(relation.type, relation.fromAnime);
  }

  return { ...anime, relations };
}

export async function getWatchlistEntry(prisma, userId, animeId) {
  return prisma.watchlist.findUnique({
    where: { userId_animeId: { userId, animeId } },
    select: { id: true },
  });
}

const QUALITY_RANK = {
  Q1080: 4,
  Q720: 3,
  Q360: 2,
  Q240: 1,
  UNKNOWN: 0,
};

function pickPlayableAsset(assets) {
  const byQuality = (a, b) =>
    (QUALITY_RANK[b.quality] ?? 0) - (QUALITY_RANK[a.quality] ?? 0);

  const hls = assets.filter((asset) => asset.kind === "HLS").sort(byQuality);
  if (hls.length) return hls[0];

  const mp4 = assets.filter((asset) => asset.kind === "MP4").sort(byQuality);
  return mp4[0] ?? null;
}

export async function getWatchPageData(prisma, slug, requestedNumber) {
  const anime = await prisma.anime.findFirst({
    where: { slug, isPublished: true },
    select: {
      id: true,
      slug: true,
      title: true,
      posterUrl: true,
      bannerUrl: true,
      thumbnailUrl: true,
      genres: { select: { genre: { select: { id: true } } } },
    },
  });

  if (!anime) return null;

  const now = new Date();
  const [rows, outgoing, incoming] = await Promise.all([
    prisma.episode.findMany({
      where: { animeId: anime.id, isPublished: true },
      orderBy: { number: "asc" },
      select: {
        id: true,
        number: true,
        title: true,
        synopsis: true,
        thumbnailUrl: true,
        durationSeconds: true,
        airDate: true,
        mediaAssets: {
          where: { isPublished: true },
          select: {
            id: true,
            kind: true,
            quality: true,
            label: true,
            url: true,
            durationSeconds: true,
            isDownloadable: true,
          },
        },
      },
    }),
    prisma.animeRelation.findMany({
      where: { fromAnimeId: anime.id, toAnime: { isPublished: true } },
      select: { toAnime: { select: animeCardSelect } },
    }),
    prisma.animeRelation.findMany({
      where: { toAnimeId: anime.id, fromAnime: { isPublished: true } },
      select: { fromAnime: { select: animeCardSelect } },
    }),
  ]);

  // Future-dated episodes are visible in the catalog but not watchable yet.
  const episodes = rows.filter(
    (episode) => !episode.airDate || episode.airDate <= now,
  );

  const requested = Number.isInteger(requestedNumber)
    ? requestedNumber
    : null;
  let episode =
    requested != null
      ? episodes.find((entry) => entry.number === requested) ?? null
      : null;

  if (!episode) {
    episode =
      episodes.find((entry) => pickPlayableAsset(entry.mediaAssets)) ??
      episodes[0] ??
      null;
  }

  const asset = episode ? pickPlayableAsset(episode.mediaAssets) : null;
  const index = episode
    ? episodes.findIndex((entry) => entry.id === episode.id)
    : -1;

  return {
    anime,
    episodes,
    episode,
    asset,
    hasEmbedOnly: Boolean(
      episode && !asset && episode.mediaAssets.some((a) => a.kind === "EMBED"),
    ),
    prevEpisode: index > 0 ? episodes[index - 1] : null,
    nextEpisode:
      index >= 0 && index < episodes.length - 1 ? episodes[index + 1] : null,
    recommended: await getWatchRecommendations(prisma, anime, [
      ...outgoing.map((entry) => entry.toAnime),
      ...incoming.map((entry) => entry.fromAnime),
    ]),
  };
}

async function getWatchRecommendations(prisma, anime, related) {
  const recommended = [];
  const seen = new Set([anime.id]);

  for (const entry of related) {
    if (recommended.length >= 8) break;
    if (!entry || seen.has(entry.id)) continue;
    seen.add(entry.id);
    recommended.push(entry);
  }

  const genreIds = anime.genres.map((entry) => entry.genre.id);
  if (recommended.length < 8 && genreIds.length) {
    const fallback = await prisma.anime.findMany({
      where: {
        isPublished: true,
        id: { notIn: [...seen] },
        genres: { some: { genreId: { in: genreIds } } },
      },
      orderBy: [ratingOrder, { title: "asc" }],
      take: 8 - recommended.length,
      select: animeCardSelect,
    });
    recommended.push(...fallback);
  }

  return recommended;
}

export async function searchAnimeSuggestions(prisma, query, take = 8) {
  const q = query.trim();
  if (q.length < 2) return [];

  return prisma.anime.findMany({
    where: {
      isPublished: true,
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { nativeTitle: { contains: q, mode: "insensitive" } },
      ],
    },
    orderBy: [ratingOrder, { title: "asc" }],
    take,
    select: {
      id: true,
      slug: true,
      title: true,
      type: true,
      releaseYear: true,
      rating: true,
      posterUrl: true,
    },
  });
}
