"use client";

import { useSyncExternalStore } from "react";
import { Timer } from "lucide-react";
import { formatCountdown } from "@/lib/schedule";

const TICK_MS = 30_000;

function subscribe(onTick) {
  const timer = setInterval(onTick, TICK_MS);
  return () => clearInterval(timer);
}

function getSnapshot() {
  return Math.floor(Date.now() / 1_000);
}

function getServerSnapshot() {
  return 0;
}

export default function CountdownBadge({ target }) {
  const now = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const remaining = now === 0 ? null : new Date(target).getTime() - now * 1_000;
  const text =
    remaining === null
      ? "Next episode"
      : remaining <= 0
        ? "Airing now"
        : `in ${formatCountdown(remaining)}`;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-500/30 bg-night-950/80 px-2 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.14em] text-gold-200 backdrop-blur">
      <Timer className="h-3 w-3" aria-hidden="true" />
      {text}
    </span>
  );
}
