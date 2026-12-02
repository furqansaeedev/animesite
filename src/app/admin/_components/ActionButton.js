"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const VARIANTS = {
  outline: "btn btn-outline btn-sm",
  gold: "btn btn-gold btn-sm",
  ghost: "btn btn-ghost btn-sm",
  danger:
    "btn btn-sm border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/15 hover:text-red-200",
};

export default function ActionButton({
  endpoint,
  method = "POST",
  payload,
  label,
  confirmLabel,
  icon: Icon,
  variant = "outline",
  successMessage = "Saved.",
  redirectTo,
  className = "",
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const buttonClass = `${VARIANTS[variant] ?? VARIANTS.outline} ${className}`;

  async function run() {
    setPending(true);
    try {
      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: payload === undefined ? undefined : JSON.stringify(payload),
      });
      const body = await response.json().catch(() => null);

      if (!response.ok) {
        toast.error(
          body?.error?.message ?? "Something went wrong. Please try again.",
        );
        return;
      }

      toast.success(successMessage);

      if (redirectTo) {
        router.push(redirectTo);
      } else {
        router.refresh();
      }
    } catch {
      toast.error("Could not reach the server. Try again.");
    } finally {
      setPending(false);
      setConfirming(false);
    }
  }

  if (confirmLabel && confirming) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <button
          type="button"
          onClick={run}
          disabled={pending}
          className={VARIANTS.danger}
        >
          {pending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : null}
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
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => (confirmLabel ? setConfirming(true) : run())}
      disabled={pending}
      className={buttonClass}
    >
      {pending ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      ) : Icon ? (
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      ) : null}
      {label}
    </button>
  );
}
