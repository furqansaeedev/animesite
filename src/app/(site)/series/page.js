import { Suspense } from "react";
import { Tv } from "lucide-react";
import CatalogListPage from "../_components/catalog/CatalogListPage";
import { PageSkeleton } from "../_components/catalog/Skeletons";

export const metadata = {
  title: "Series",
  description:
    "Every published anime series in the AIME catalog. Filter by genre, release year and status, then sort by popularity, rating, newest or title.",
};

export default function SeriesPage({ searchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CatalogListPage
        searchParams={searchParams}
        lockedType="TV"
        basePath="/series"
        eyebrow="The catalog"
        title="Series"
        description="Every published series in one place. Search, filter and sort with live catalog queries — results update as you narrow the selection."
        icon={Tv}
      />
    </Suspense>
  );
}
