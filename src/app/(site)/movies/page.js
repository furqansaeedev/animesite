import { Suspense } from "react";
import { Film } from "lucide-react";
import CatalogListPage from "../_components/catalog/CatalogListPage";
import { PageSkeleton } from "../_components/catalog/Skeletons";

export const metadata = {
  title: "Movies",
  description:
    "Every published anime movie in the AIME catalog. Filter by genre, release year and status, then sort by popularity, rating, newest or title.",
};

export default function MoviesPage({ searchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CatalogListPage
        searchParams={searchParams}
        lockedType="MOVIE"
        basePath="/movies"
        eyebrow="The catalog"
        title="Movies"
        description="Every published movie in one place. Search, filter and sort with live catalog queries — results update as you narrow the selection."
        icon={Film}
      />
    </Suspense>
  );
}
