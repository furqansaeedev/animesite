export async function getAnimeReviews(prisma, animeId, viewerId = null) {
  const [approved, summary, viewer] = await Promise.all([
    prisma.review.findMany({
      where: { animeId, status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      take: 12,
      select: {
        id: true,
        rating: true,
        body: true,
        createdAt: true,
        user: { select: { username: true, name: true, image: true } },
      },
    }),
    prisma.review.aggregate({
      where: { animeId, status: "APPROVED" },
      _avg: { rating: true },
      _count: { _all: true },
    }),
    viewerId
      ? prisma.review.findUnique({
          where: { userId_animeId: { userId: viewerId, animeId } },
          select: { id: true, rating: true, body: true, status: true },
        })
      : null,
  ]);

  return {
    approved,
    average: summary._avg.rating,
    count: summary._count._all,
    viewer,
  };
}
