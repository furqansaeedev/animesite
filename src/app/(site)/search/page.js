import { Suspense } from "react";
import { redirect } from "next/navigation";
import { GridSkeleton } from "../_components/catalog/Skeletons";
import SearchResults from "./SearchResults";
import { toURLSearchParams } from "@/lib/search-params";

// Blocking route: /search without a query must redirect before streaming.
export const instant = false;

export const metadata = {
  title: "Search",
  description: "Search results from the AIME catalog.",
};

export default async function SearchPage({ searchParams }) {
  const params = toURLSearchParams(await searchParams);

  if (!(params.get("q") ?? "").trim()) {
    redirect("/series");
  }

  return (
    <div className="shell py-12 lg:py-16">
      <Suspense fallback={<GridSkeleton />}>
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
