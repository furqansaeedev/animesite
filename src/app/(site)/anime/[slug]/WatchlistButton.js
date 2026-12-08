"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function WatchlistButton({
  animeId,
  title,
  initialSaved = false,
  isAuthenticated = false,
  callbackUrl,
  variant = "primary",
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const [pending, setPending] = useState(false);

  const toggleWatchlist = async () => {
    if (!isAuthenticated) {
      router.push(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
      return;
    }
    if (pending) return;

    const nextSaved = !saved;
    setPending(true);
    setSaved(nextSaved);

    try {
      const response = await fetch("/api/watchlist", {
        method: nextSaved ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ animeId }),
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(
          payload?.error?.message ?? "Could not update your watchlist.",
        );
      }

      toast.success(
        nextSaved
          ? `Added “${title}” to your watchlist.`
          : `Removed “${title}” from your watchlist.`,
      );
      router.refresh();
    } catch (error) {
      setSaved(!nextSaved);
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not update your watchlist.",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggleWatchlist}
      disabled={pending}
      aria-pressed={saved}
      className={`${saved || variant === "outline" ? "btn btn-outline" : "btn btn-gold"} disabled:opacity-70`}
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : saved ? (
        <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Bookmark className="h-4 w-4" aria-hidden="true" />
      )}
      {saved ? "In watchlist" : "Add to watchlist"}
    </button>
  );
}
