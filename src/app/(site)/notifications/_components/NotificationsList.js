"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { formatRelativeDate } from "@/lib/format";
import { getNotificationMeta } from "@/lib/notifications";

export default function NotificationsList({ items }) {
  const router = useRouter();
  const [pendingAll, setPendingAll] = useState(false);
  const [pendingId, setPendingId] = useState(null);
  const unread = items.filter((item) => !item.readAt).length;

  const markAll = async () => {
    setPendingAll(true);
    try {
      const response = await fetch("/api/notifications/read-all", {
        method: "POST",
      });
      if (!response.ok) {
        toast.error("Could not mark notifications as read.");
        return;
      }
      toast.success("All notifications marked as read.");
      router.refresh();
    } catch {
      toast.error("Could not reach the server. Try again.");
    } finally {
      setPendingAll(false);
    }
  };

  const markOne = async (id) => {
    setPendingId(id);
    try {
      const response = await fetch("/api/notifications/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!response.ok) {
        toast.error("Could not mark this notification as read.");
        return;
      }
      router.refresh();
    } catch {
      toast.error("Could not reach the server. Try again.");
    } finally {
      setPendingId(null);
    }
  };

  if (!items.length) {
    return (
      <div className="grid place-items-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-16 text-center">
        <span className="grid h-11 w-11 place-items-center rounded-full border border-gold-500/25 bg-gold-500/10 text-gold-300">
          <Bell className="h-5 w-5" aria-hidden="true" />
        </span>
        <p className="mt-3 text-sm font-medium text-ink">No notifications yet</p>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-ink-subtle">
          Episode releases and announcements from the AIME team will appear
          here.
        </p>
      </div>
    );
  }

  return (
    <div>
      {unread > 0 ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={markAll}
            disabled={pendingAll}
            className="btn btn-outline btn-sm"
          >
            {pendingAll ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Mark all as read
          </button>
        </div>
      ) : null}

      <ol className="mt-4 space-y-3">
        {items.map((item) => {
          const body = (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {!item.readAt ? (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-gold-400"
                    aria-label="Unread"
                  />
                ) : null}
                <p
                  className={`text-sm ${
                    item.readAt
                      ? "font-medium text-ink-muted"
                      : "font-semibold text-ink"
                  }`}
                >
                  {item.title}
                </p>
                <span className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-gold-400/80">
                  {getNotificationMeta(item.type).label}
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                {item.message}
              </p>
              <p className="mt-2 text-[0.68rem] text-ink-subtle">
                {formatRelativeDate(item.publishedAt ?? item.createdAt)}
              </p>
            </>
          );

          return (
            <li
              key={item.id}
              className={`surface p-4 ${
                item.readAt ? "opacity-80" : "border-gold-500/20"
              }`}
            >
              {item.linkUrl ? (
                <Link href={item.linkUrl} className="block">
                  {body}
                </Link>
              ) : (
                body
              )}
              {!item.readAt ? (
                <button
                  type="button"
                  onClick={() => markOne(item.id)}
                  disabled={pendingId === item.id}
                  className="btn btn-ghost btn-sm mt-3"
                >
                  {pendingId === item.id ? (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Mark as read
                </button>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
