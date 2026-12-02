"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { toast } from "sonner";
import {
  Bell,
  ChevronDown,
  ExternalLink,
  Loader2,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Star,
} from "lucide-react";

export default function AdminTopbar({
  onOpenSidebar,
  admin,
  pendingReviews = 0,
  recentPending = [],
}) {
  const [openMenu, setOpenMenu] = useState(null);
  const [signingOut, setSigningOut] = useState(false);
  const rootRef = useRef(null);
  const router = useRouter();

  const displayName = admin?.name || admin?.username || "Admin";
  const initial = displayName.trim().charAt(0).toUpperCase() || "A";
  const roleLabel = admin?.adminRoleName ?? "Admin";

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut({ redirect: false });
      toast.success("Signed out.");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Could not sign out. Try again.");
      setSigningOut(false);
    }
  };

  useEffect(() => {
    if (!openMenu) return;

    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpenMenu(null);
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenu]);

  const toggle = (menu) =>
    setOpenMenu((current) => (current === menu ? null : menu));
  const close = () => setOpenMenu(null);
  const badge = pendingReviews > 9 ? "9+" : String(pendingReviews);

  return (
    <header className="sticky top-0 z-30 border-b border-white/5 bg-night-950/85 backdrop-blur-xl">
      <div className="flex h-18 items-center gap-3 px-4 sm:px-6 lg:px-10">
        <button
          type="button"
          className="icon-btn lg:hidden"
          onClick={onOpenSidebar}
          aria-label="Open admin menu"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <form
          action="/admin/anime"
          className="relative hidden w-full max-w-md sm:block"
        >
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <input
            name="q"
            type="search"
            placeholder="Search anime by title…"
            aria-label="Search anime"
            className="input py-2 pl-10"
          />
        </form>

        <div ref={rootRef} className="ml-auto flex items-center gap-1.5">
          <div className="relative">
            <button
              type="button"
              className="icon-btn relative"
              aria-label={
                pendingReviews > 0
                  ? `Admin notifications, ${pendingReviews} pending reviews`
                  : "Admin notifications"
              }
              aria-expanded={openMenu === "notifications"}
              aria-controls="aime-admin-notifications"
              onClick={() => toggle("notifications")}
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
              {pendingReviews > 0 ? (
                <span className="absolute -top-0.5 right-0 grid h-4 min-w-4 place-items-center rounded-full bg-gold-500 px-1 text-[0.6rem] font-bold leading-none text-night-950">
                  {badge}
                </span>
              ) : null}
            </button>

            {openMenu === "notifications" ? (
              <div
                id="aime-admin-notifications"
                className="dropdown-panel right-0"
                aria-label="Admin notifications"
              >
                <div className="flex items-center justify-between px-3 pb-2 pt-1">
                  <p className="text-[0.68rem] font-semibold uppercase tracking-[0.28em] text-ink-subtle">
                    Moderation queue
                  </p>
                  {pendingReviews > 0 ? (
                    <span className="rounded-full border border-gold-500/30 bg-gold-500/10 px-2 py-0.5 text-[0.6rem] font-semibold text-gold-300">
                      {badge} pending
                    </span>
                  ) : null}
                </div>

                {recentPending.length ? (
                  <ul className="grid gap-1 px-1">
                    {recentPending.map((review) => (
                      <li key={review.id}>
                        <Link
                          href="/admin/reviews?status=PENDING"
                          onClick={close}
                          className="block rounded-xl px-3 py-2.5 transition hover:bg-white/5"
                        >
                          <span className="flex items-center gap-1.5 text-xs font-medium text-gold-200">
                            <Star
                              className="h-3 w-3 fill-gold-400 text-gold-400"
                              aria-hidden="true"
                            />
                            {review.rating}/10 · {review.animeTitle}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-ink-subtle">
                            by {review.username} · awaiting review
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="rounded-xl border border-white/5 bg-white/[0.02] px-4 py-8 text-center">
                    <span className="mx-auto grid h-10 w-10 place-items-center rounded-full border border-gold-500/25 bg-gold-500/10 text-gold-300">
                      <Bell className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                    <p className="mt-3 text-sm font-medium text-ink">
                      Nothing to review
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-subtle">
                      New member reviews appear here for moderation.
                    </p>
                  </div>
                )}
              </div>
            ) : null}
          </div>

          <div className="relative">
            <button
              type="button"
              className="flex items-center gap-2 rounded-full border border-white/10 bg-surface py-1 pl-1 pr-2.5 text-left transition duration-300 hover:border-gold-500/40"
              aria-label="Admin account menu"
              aria-expanded={openMenu === "account"}
              aria-controls="aime-admin-account"
              onClick={() => toggle("account")}
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-gold-500/10 font-display text-sm font-semibold text-gold-300">
                {initial}
              </span>
              <span className="hidden sm:block">
                <span className="block max-w-36 truncate text-xs font-medium text-ink">
                  {displayName}
                </span>
                <span className="block max-w-36 truncate text-[0.58rem] uppercase tracking-[0.2em] text-ink-subtle">
                  {roleLabel}
                </span>
              </span>
              <ChevronDown
                className={`h-4 w-4 text-ink-subtle transition duration-200 ${
                  openMenu === "account" ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {openMenu === "account" ? (
              <div
                id="aime-admin-account"
                className="dropdown-panel right-0"
                aria-label="Admin account"
              >
                <div className="border-b border-white/5 px-3 pb-3 pt-1">
                  <p className="truncate text-sm font-medium text-ink">
                    {displayName}
                  </p>
                  <p className="truncate text-xs text-ink-subtle">
                    {admin?.email}
                  </p>
                  <p className="mt-1 text-[0.6rem] font-semibold uppercase tracking-[0.22em] text-gold-400/80">
                    {roleLabel}
                  </p>
                </div>
                <div className="grid gap-1 px-1 pt-2">
                  <Link href="/" onClick={close} className="menu-item">
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    View site
                  </Link>
                  <Link
                    href="/admin/settings/admins"
                    onClick={close}
                    className="menu-item"
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Admin settings
                  </Link>
                  <Link
                    href="/admin/settings/website"
                    onClick={close}
                    className="menu-item"
                  >
                    <Settings className="h-4 w-4" aria-hidden="true" />
                    Website settings
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={signingOut}
                    className="menu-item text-red-300 hover:text-red-200 disabled:opacity-60"
                  >
                    {signingOut ? (
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                    )}
                    {signingOut ? "Signing out…" : "Log out"}
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
