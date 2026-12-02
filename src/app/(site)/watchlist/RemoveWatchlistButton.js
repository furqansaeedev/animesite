"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, X } from "lucide-react";

export default function RemoveWatchlistButton({ animeId, title }) {
  const [removing, setRemoving] = useState(false);
  const router = useRouter();

  const handleRemove = async () => {
    setRemoving(true);
    try {
      const response = await fetch("/api/watchlist", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ animeId }),
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          payload?.error?.message ?? "Could not update your watchlist.",
        );
      }

      toast.success(`Removed ${title}.`);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not update your watchlist.",
      );
      setRemoving(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleRemove}
      disabled={removing}
      className="btn btn-outline btn-sm mt-2 w-full disabled:opacity-60"
    >
      {removing ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      {removing ? "Removing…" : "Remove"}
    </button>
  );
}
