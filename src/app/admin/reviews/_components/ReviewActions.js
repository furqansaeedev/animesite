"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Loader2, Trash2, X } from "lucide-react";
import { decideReview, deleteReview } from "../actions";

export default function ReviewActions({ reviewId }) {
  const router = useRouter();
  const [pending, setPending] = useState(null);
  const [confirming, setConfirming] = useState(false);

  const decide = async (status) => {
    setPending(status);
    try {
      const result = await decideReview({ id: reviewId, status });
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      toast.success(
        status === "APPROVED" ? "Review approved." : "Review rejected.",
      );
      router.refresh();
    } catch {
      toast.error("Could not reach the server. Try again.");
    } finally {
      setPending(null);
    }
  };

  const remove = async () => {
    setPending("DELETE");
    try {
      const result = await deleteReview({ id: reviewId });
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Review deleted.");
      router.refresh();
    } catch {
      toast.error("Could not reach the server. Try again.");
    } finally {
      setPending(null);
      setConfirming(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => decide("APPROVED")}
        disabled={pending !== null}
        className="btn btn-gold btn-sm"
      >
        {pending === "APPROVED" ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        Approve
      </button>
      <button
        type="button"
        onClick={() => decide("REJECTED")}
        disabled={pending !== null}
        className="btn btn-outline btn-sm"
      >
        {pending === "REJECTED" ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        Reject
      </button>
      {confirming ? (
        <>
          <button
            type="button"
            onClick={remove}
            disabled={pending !== null}
            className="btn btn-sm border border-red-500/40 bg-red-500/15 text-red-200 hover:bg-red-500/20"
          >
            {pending === "DELETE" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Confirm delete
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            disabled={pending !== null}
            className="btn btn-ghost btn-sm"
          >
            Cancel
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="btn btn-ghost btn-sm text-red-300 hover:text-red-200"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Delete
        </button>
      )}
    </div>
  );
}
