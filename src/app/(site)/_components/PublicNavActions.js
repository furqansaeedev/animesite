"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { toast } from "sonner";
import {
  Bell,
  Bookmark,
  CheckCheck,
  History,
  Loader2,
  LogIn,
  LogOut,
  Settings,
  ShieldCheck,
  User,
  UserPlus,
} from "lucide-react";
import { formatRelativeDate } from "@/lib/format";
import { getNotificationMeta } from "@/lib/notifications";

export default function PublicNavActions({ user = null, unreadCount = 0 }) {
  const [openMenu, setOpenMenu] = useState(null);
  const [signingOut, setSigningOut] = useState(false);
  const [notifications, setNotifications] = useState(null);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState(false);
  const rootRef = useRef(null);
  const router = useRouter();
  const panelUnread = notifications
    ? notifications.filter((item) => !item.readAt).length
    : unreadCount;

  const loadNotifications = useCallback(async () => {
    setNotificationsLoading(true);
    setNotificationsError(false);
    try {
      const response = await fetch("/api/notifications");
      if (!response.ok) {
        throw new Error("Request failed");
      }
      const data = await response.json();
      const payload = data?.data ?? data;
      setNotifications(Array.isArray(payload?.items) ? payload.items : []);
    } catch {
      setNotificationsError(true);
    } finally {
      setNotificationsLoading(false);
    }
  }, []);

  const toggleNotifications = () => {
    if (openMenu === "notifications") {
      setOpenMenu(null);
      return;
    }
    setOpenMenu("notifications");
    if (user) {
      loadNotifications();
    }
  };

  const markRead = async (id) => {
    const target = notifications?.find((item) => item.id === id);
    if (!target || target.readAt) return;

    setNotifications((items) =>
      items.map((item) =>
        item.id === id
          ? { ...item, readAt: new Date().toISOString() }
          : item,
      ),
    );

    try {
      const response = await fetch("/api/notifications/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!response.ok) {
        throw new Error("Request failed");
      }
      router.refresh();
    } catch {
      setNotifications((items) =>
        items.map((item) =>
          item.id === id ? { ...item, readAt: null } : item,
        ),
      );
      toast.error("Could not mark notification as read.");
    }
  };

  const markAllRead = async () => {
    const previousItems = notifications;
    const now = new Date().toISOString();

    setNotifications((items) =>
      items
        ? items.map((item) => ({ ...item, readAt: item.readAt ?? now }))
        : items,
    );

    try {
      const response = await fetch("/api/notifications/read-all", {
        method: "POST",
      });
      if (!response.ok) {
        throw new Error("Request failed");
      }
      router.refresh();
    } catch {
      setNotifications(previousItems);
      toast.error("Could not mark notifications as read.");
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    close();
    try {
      await signOut({ redirect: false });
      toast.success("Signed out.");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Could not sign out. Try again.");
    } finally {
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
  const unreadLabel = unreadCount > 9 ? "9+" : String(unreadCount);
  const displayName = user?.username || user?.name || "";

  return (
    <div ref={rootRef} className="flex items-center gap-1">
      <div className="relative">
        <button
          type="button"
          className="icon-btn relative"
          aria-label={
            unreadCount > 0
              ? `Notifications, ${unreadCount} unread`
              : "Notifications"
          }
          aria-expanded={openMenu === "notifications"}
          aria-controls="aime-notifications-panel"
          onClick={toggleNotifications}
        >
          <Bell className="h-5 w-5" aria-hidden="true" />
          {unreadCount > 0 ? (
            <span className="absolute -top-0.5 right-0 grid h-4 min-w-4 place-items-center rounded-full bg-gold-500 px-1 text-[0.6rem] font-bold leading-none text-night-950">
              {unreadLabel}
            </span>
          ) : null}
        </button>

        {openMenu === "notifications" ? (
          <div
            id="aime-notifications-panel"
            className="dropdown-panel right-0 max-sm:fixed max-sm:inset-x-3 max-sm:top-[4.75rem] max-sm:mt-0 max-sm:w-auto max-sm:max-w-none max-sm:bg-night-900"
            aria-label="Notifications"
          >
            <div className="flex items-center justify-between px-3 pb-2 pt-1">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.28em] text-ink-subtle">
                Notifications
              </p>
              {user && panelUnread > 0 ? (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-[0.65rem] font-semibold text-gold-300 transition hover:text-gold-200"
                >
                  <CheckCheck className="h-3 w-3" aria-hidden="true" />
                  Mark all read
                </button>
              ) : null}
            </div>

            {!user ? (
              <div className="rounded-xl border border-white/5 bg-white/[0.02] px-4 py-8 text-center">
                <span className="mx-auto grid h-10 w-10 place-items-center rounded-full border border-gold-500/25 bg-gold-500/10 text-gold-300">
                  <Bell className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-medium text-ink">
                  No notifications yet
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-subtle">
                  Sign in to receive episode alerts and announcements.
                </p>
                <Link
                  href="/login"
                  onClick={close}
                  className="btn btn-outline btn-sm mt-4"
                >
                  Sign in
                </Link>
              </div>
            ) : notificationsLoading && !notifications ? (
              <div className="grid place-items-center rounded-xl border border-white/5 bg-white/[0.02] px-4 py-10">
                <Loader2
                  className="h-5 w-5 animate-spin text-gold-400"
                  aria-hidden="true"
                />
                <p className="mt-2 text-xs text-ink-subtle">
                  Loading notifications…
                </p>
              </div>
            ) : notificationsError ? (
              <div className="rounded-xl border border-white/5 bg-white/[0.02] px-4 py-8 text-center">
                <p className="text-sm font-medium text-ink">
                  Could not load notifications
                </p>
                <button
                  type="button"
                  onClick={loadNotifications}
                  className="btn btn-outline btn-sm mt-3"
                >
                  Try again
                </button>
              </div>
            ) : notifications && notifications.length > 0 ? (
              <div className="max-h-80 space-y-0.5 overflow-y-auto">
                {notifications.map((item) => {
                  const { label, Icon } = getNotificationMeta(item.type);
                  const body = (
                    <>
                      <span
                        className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border ${
                          item.readAt
                            ? "border-white/10 bg-white/5 text-ink-subtle"
                            : "border-gold-500/25 bg-gold-500/10 text-gold-300"
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span
                            className={`truncate text-sm ${
                              item.readAt
                                ? "font-medium text-ink-muted"
                                : "font-semibold text-ink"
                            }`}
                          >
                            {item.title}
                          </span>
                          {!item.readAt ? (
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold-400"
                              aria-label="Unread"
                            />
                          ) : null}
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-ink-muted">
                          {item.message}
                        </span>
                        <span className="mt-1 block text-[0.62rem] text-ink-subtle">
                          {label} ·{" "}
                          {formatRelativeDate(
                            item.publishedAt ?? item.createdAt,
                          )}
                        </span>
                      </span>
                    </>
                  );

                  return item.linkUrl ? (
                    <Link
                      key={item.id}
                      href={item.linkUrl}
                      onClick={() => {
                        markRead(item.id);
                        close();
                      }}
                      className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition duration-200 hover:bg-white/5"
                    >
                      {body}
                    </Link>
                  ) : (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => markRead(item.id)}
                      className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition duration-200 hover:bg-white/5"
                    >
                      {body}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-white/5 bg-white/[0.02] px-4 py-8 text-center">
                <span className="mx-auto grid h-10 w-10 place-items-center rounded-full border border-gold-500/25 bg-gold-500/10 text-gold-300">
                  <Bell className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-medium text-ink">
                  No notifications yet
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-subtle">
                  Episode releases and announcements will appear here.
                </p>
              </div>
            )}

            {user ? (
              <div className="mt-1 border-t border-white/5 pt-1">
                <Link
                  href="/notifications"
                  onClick={close}
                  className="menu-item justify-center text-xs font-semibold text-gold-300 hover:text-gold-200"
                >
                  View all notifications
                </Link>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="relative">
        <button
          type="button"
          className="ml-0.5 grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-surface text-ink-muted transition duration-300 hover:border-gold-500/40 hover:text-gold-200"
          aria-label="Account menu"
          aria-expanded={openMenu === "account"}
          aria-controls="aime-account-panel"
          onClick={() => toggle("account")}
        >
          {user?.image ? (
            <Image
              src={user.image}
              alt=""
              width={40}
              height={40}
              className="h-full w-full rounded-full object-cover"
            />
          ) : (
            <User className="h-5 w-5" aria-hidden="true" />
          )}
        </button>

        {openMenu === "account" ? (
          <div
            id="aime-account-panel"
            className="dropdown-panel right-0 max-sm:fixed max-sm:inset-x-3 max-sm:top-[4.75rem] max-sm:mt-0 max-sm:w-auto max-sm:max-w-none max-sm:bg-night-900"
            aria-label="Account"
          >
            {user ? (
              <>
                <div className="border-b border-white/5 px-3 pb-3 pt-1">
                  <p className="truncate text-sm font-medium text-ink">
                    {displayName}
                  </p>
                  <p className="truncate text-xs text-ink-subtle">
                    {user.email}
                  </p>
                </div>
                <div className="pt-2">
                  {user.role === "ADMIN" ? (
                    <Link
                      href="/admin"
                      onClick={close}
                      className="menu-item text-gold-300 hover:text-gold-200"
                    >
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      Admin panel
                    </Link>
                  ) : null}
                  <Link href="/profile" onClick={close} className="menu-item">
                    <User className="h-4 w-4" aria-hidden="true" />
                    My Profile
                  </Link>
                  <Link href="/watchlist" onClick={close} className="menu-item">
                    <Bookmark className="h-4 w-4" aria-hidden="true" />
                    My Watchlist
                  </Link>
                  <Link href="/history" onClick={close} className="menu-item">
                    <History className="h-4 w-4" aria-hidden="true" />
                    Watch History
                  </Link>
                  <Link href="/settings" onClick={close} className="menu-item">
                    <Settings className="h-4 w-4" aria-hidden="true" />
                    Settings
                  </Link>
                  <div className="mt-2 border-t border-white/5 pt-2">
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
              </>
            ) : (
              <>
                <div className="px-3 pb-3 pt-1">
                  <p className="text-[0.68rem] font-semibold uppercase tracking-[0.28em] text-ink-subtle">
                    Welcome to AIME
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-ink-subtle">
                    Sign in to sync your watchlist, history and notifications.
                  </p>
                </div>
                <div className="grid gap-2 px-2 pb-1">
                  <Link
                    href="/login"
                    onClick={close}
                    className="btn btn-gold w-full"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    onClick={close}
                    className="btn btn-outline w-full"
                  >
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    Create account
                  </Link>
                </div>
              </>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
