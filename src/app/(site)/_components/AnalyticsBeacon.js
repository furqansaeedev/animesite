"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const VISITOR_KEY = "aime:visitor-id";
const LAST_PREFIX = "aime:pv:";
const WINDOW_MS = 30 * 60 * 1000;
const EXCLUDED_PREFIXES = ["/admin", "/api", "/_next"];

function getVisitorId() {
  try {
    let id = window.localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = crypto.randomUUID();
      window.localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

export default function AnalyticsBeacon() {
  const pathname = usePathname();

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!pathname) return;
    if (EXCLUDED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
      return;
    }

    const key = `${LAST_PREFIX}${pathname}`;
    try {
      const last = Number(window.sessionStorage.getItem(key) ?? 0);
      if (Date.now() - last < WINDOW_MS) return;
      window.sessionStorage.setItem(key, String(Date.now()));
    } catch {
      return;
    }

    const body = JSON.stringify({ path: pathname, visitorId: getVisitorId() });
    const endpoint = "/api/analytics/view";

    if (typeof navigator.sendBeacon === "function") {
      navigator.sendBeacon(
        endpoint,
        new Blob([body], { type: "application/json" }),
      );
      return;
    }

    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);

  return null;
}
