import Link from "next/link";
import { Pencil, Users } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import { getPagination, getPaginationMeta } from "@/lib/pagination";
import { toURLSearchParams } from "@/lib/search-params";
import { formatDate } from "@/lib/format";
import AdminPageHeader from "../_components/AdminPageHeader";
import EmptyPanel from "../_components/EmptyPanel";
import FilterBar from "../_components/FilterBar";
import Pagination from "../_components/Pagination";
import StatusPill from "../_components/StatusPill";

export const metadata = {
  title: "Users",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function AdminUsersPage({ searchParams }) {
  await requireAdminPage("users.manage");
  const params = toURLSearchParams(await searchParams);

  const q = (params.get("q") ?? "").trim();
  const role = ["USER", "ADMIN"].includes(params.get("role"))
    ? params.get("role")
    : "";
  const state = ["active", "disabled"].includes(params.get("state"))
    ? params.get("state")
    : "";
  const pagination = getPagination(params);

  const where = {
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { username: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(role ? { role } : {}),
    ...(state === "active" ? { isActive: true } : {}),
    ...(state === "disabled" ? { isActive: false } : {}),
  };

  const prisma = getPrisma();
  const [rows, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: pagination.skip,
      take: pagination.take,
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        image: true,
        role: true,
        isActive: true,
        createdAt: true,
        adminRole: { select: { name: true } },
        _count: { select: { reviews: true, watchlist: true } },
      },
    }),
    prisma.user.count({ where }),
  ]);

  const meta = getPaginationMeta({
    page: pagination.page,
    pageSize: pagination.pageSize,
    total,
  });
  const hasFilters = Boolean(q || role || state);

  return (
    <div className="mx-auto w-full max-w-6xl">
      <AdminPageHeader
        eyebrow="Community"
        title="Users"
        description="Registered accounts, roles and account status. Passwords are never displayed."
      />

      <div className="mt-8">
        <FilterBar action="/admin/users" clearHref="/admin/users">
          <div>
            <label htmlFor="q" className="filter-label">
              Search
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Name, username or email"
              className="input w-64"
            />
          </div>
          <div>
            <label htmlFor="role" className="filter-label">
              Role
            </label>
            <select
              id="role"
              name="role"
              defaultValue={role}
              className="input w-32"
            >
              <option value="">All</option>
              <option value="USER">User</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
          <div>
            <label htmlFor="state" className="filter-label">
              Status
            </label>
            <select
              id="state"
              name="state"
              defaultValue={state}
              className="input w-32"
            >
              <option value="">All</option>
              <option value="active">Active</option>
              <option value="disabled">Disabled</option>
            </select>
          </div>
        </FilterBar>
      </div>

      {rows.length ? (
        <>
          <ol className="mt-6 divide-y divide-white/5">
            {rows.map((user) => (
              <li
                key={user.id}
                className="flex flex-wrap items-center gap-4 py-4"
              >
                {user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.image}
                    alt=""
                    className="h-10 w-10 shrink-0 rounded-full border border-white/10 object-cover"
                  />
                ) : (
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-gold-500/25 bg-gold-500/10 text-sm font-semibold text-gold-200">
                    {(user.name || user.username).slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/users/${user.id}`}
                      className="truncate text-sm font-medium text-ink transition hover:text-gold-200"
                    >
                      {user.name || user.username}
                    </Link>
                    <span className="truncate text-xs text-ink-subtle">
                      @{user.username}
                    </span>
                    <StatusPill label={user.role} />
                    {user.adminRole ? (
                      <StatusPill label={user.adminRole.name} tone="sky" />
                    ) : null}
                    {!user.isActive ? (
                      <StatusPill label="Disabled" tone="red" />
                    ) : null}
                  </div>
                  <p className="mt-1 truncate text-xs text-ink-subtle">
                    {user.email} · joined {formatDate(user.createdAt)} ·{" "}
                    {user._count.watchlist} saves · {user._count.reviews} reviews
                  </p>
                </div>
                <Link
                  href={`/admin/users/${user.id}`}
                  className="btn btn-outline btn-sm"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Manage
                </Link>
              </li>
            ))}
          </ol>
          <Pagination
            basePath="/admin/users"
            params={Object.fromEntries(params.entries())}
            meta={meta}
          />
        </>
      ) : (
        <div className="mt-6">
          <EmptyPanel
            icon={Users}
            title={hasFilters ? "No users match" : "No users yet"}
            description={
              hasFilters
                ? "Try a different search or clear the filters."
                : "Registered accounts will appear here."
            }
          >
            {hasFilters ? (
              <Link href="/admin/users" className="btn btn-outline btn-sm">
                Clear filters
              </Link>
            ) : null}
          </EmptyPanel>
        </div>
      )}
    </div>
  );
}
