import { connection } from "next/server";
import AnimeSection from "../catalog/AnimeSection";
import { getRecommendedAnime } from "@/lib/catalog";
import { getCurrentUser } from "@/lib/getCurrentUser";
import { getPrisma } from "@/lib/prisma";

export default async function RecommendedSection() {
  await connection();
  const user = await getCurrentUser();
  const items = await getRecommendedAnime(getPrisma(), {
    userId: user?.id ?? null,
  });

  if (!items.length) return null;

  return (
    <AnimeSection
      eyebrow={user ? "Based on your activity" : "Editorial picks"}
      title={user ? "Recommended for you" : "Start with these"}
      description={
        user
          ? "A selection drawn from the genres in your watchlist and watch history."
          : "Top-rated titles from the current season, chosen as an easy way in."
      }
      href="/series"
      items={items}
      className="py-10"
    />
  );
}
