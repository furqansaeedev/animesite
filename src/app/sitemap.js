import { connection } from "next/server";
import { getPrisma } from "@/lib/prisma";

const baseUrl = (process.env.APP_URL || "http://localhost:3000").replace(
  /\/+$/,
  "",
);

const staticRoutes = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/series", changeFrequency: "daily", priority: 0.9 },
  { path: "/movies", changeFrequency: "daily", priority: 0.9 },
  { path: "/drama", changeFrequency: "daily", priority: 0.8 },
  { path: "/miraculous", changeFrequency: "daily", priority: 0.8 },
  { path: "/schedule", changeFrequency: "daily", priority: 0.7 },
  { path: "/download", changeFrequency: "weekly", priority: 0.5 },
];

export default async function sitemap() {
  // Content is database-driven, so never freeze the sitemap at build time.
  await connection();
  const prisma = getPrisma();

  const [anime, genres] = await Promise.all([
    prisma.anime.findMany({
      where: { isPublished: true },
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
      take: 5000,
    }),
    prisma.genre.findMany({
      where: { anime: { some: { anime: { isPublished: true } } } },
      select: { slug: true, updatedAt: true },
    }),
  ]);

  return [
    ...staticRoutes.map((route) => ({
      url: `${baseUrl}${route.path}`,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    })),
    ...anime.map((item) => ({
      url: `${baseUrl}/anime/${item.slug}`,
      lastModified: item.updatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    })),
    ...genres.map((genre) => ({
      url: `${baseUrl}/genres/${genre.slug}`,
      lastModified: genre.updatedAt,
      changeFrequency: "weekly",
      priority: 0.5,
    })),
  ];
}
