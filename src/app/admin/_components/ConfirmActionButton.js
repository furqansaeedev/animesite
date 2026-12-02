"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";

export default function ConfirmActionButton({
  action,
  payload,
  label,
  confirmLabel = "Confirm delete",
  successMessage = "Deleted.",
  description,
  redirectTo,
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const run = async () => {
    setPending(true);
    try {
      const result = await action(payload);
      if (result?.error) {
        toast.error(result.error);
        setPending(false);
        setConfirming(false);
        return;
      }
      toast.success(successMessage);
      if (redirectTo) {
        router.replace(redirectTo);
      }
      router.refresh();
    } catch {
      toast.error("Could not reach the server. Try again.");
      setPending(false);
      setConfirming(false);
    }
  };

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="btn btn-sm border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/15 hover:text-red-200"
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        {label}
      </button>
    );
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={run}
        disabled={pending}
        className="btn btn-sm border border-red-500/40 bg-red-500/15 text-red-200 hover:bg-red-500/20"
      >
        {pending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {confirmLabel}
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        disabled={pending}
        className="btn btn-ghost btn-sm"
      >
        Cancel
      </button>
      {description ? (
        <span className="text-xs text-ink-subtle">{description}</span>
      ) : null}
    </span>
  );
}
