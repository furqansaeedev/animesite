import Link from "next/link";
import { Pencil, Plus, Tags } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import AdminPageHeader from "../_components/AdminPageHeader";
import EmptyPanel from "../_components/EmptyPanel";

export const metadata = {
  title: "Genres",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function AdminGenresPage() {
  await requireAdminPage("genres.manage");
  const genres = await getPrisma().genre.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      _count: { select: { anime: true } },
    },
  });

  return (
    <div className="mx-auto w-full max-w-5xl">
      <AdminPageHeader
        eyebrow="Catalog"
        title="Genres"
        description="Genres power browse and search filters across the public site."
        actions={
          <Link href="/admin/genres/new" className="btn btn-gold btn-sm">
            <Plus className="h-4 w-4" aria-hidden="true" />
            New genre
          </Link>
        }
      />

      {genres.length ? (
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {genres.map((genre) => (
            <li key={genre.id} className="surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">
                    {genre.name}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[0.68rem] text-ink-subtle">
                    /genres/{genre.slug}
                  </p>
                </div>
                <Link
                  href={`/admin/genres/${genre.id}`}
                  className="btn btn-ghost btn-sm shrink-0"
                  aria-label={`Edit ${genre.name}`}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </Link>
              </div>
              {genre.description ? (
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                  {genre.description}
                </p>
              ) : null}
              <p className="mt-3 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-gold-400/80">
                {genre._count.anime} title
                {genre._count.anime === 1 ? "" : "s"}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-8">
          <EmptyPanel
            icon={Tags}
            title="No genres yet"
            description="Create genres so titles can be filtered and discovered."
          >
            <Link href="/admin/genres/new" className="btn btn-gold btn-sm">
              <Plus className="h-4 w-4" aria-hidden="true" />
              New genre
            </Link>
          </EmptyPanel>
        </div>
      )}
    </div>
  );
}
