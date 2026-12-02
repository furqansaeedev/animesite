"use client";

import { useState, useTransition } from "react";
import { signOut } from "next-auth/react";
import { toast } from "sonner";
import { Loader2, ShieldAlert, Trash2 } from "lucide-react";
import { deleteAccount } from "../actions";

export default function DangerZone({ hasPassword, username }) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [pending, startTransition] = useTransition();

  const handleSubmit = (event) => {
    event.preventDefault();

    if (confirmation.trim().toLowerCase() !== username.toLowerCase()) {
      toast.error(`Type ${username} to confirm.`);
      return;
    }
    if (hasPassword && !password) {
      toast.error("Enter your password to confirm.");
      return;
    }

    startTransition(async () => {
      const result = await deleteAccount({ password });
      if (result?.error) {
        toast.error(result.error);
        return;
      }

      try {
        window.localStorage.removeItem("aime:visitor-id");
      } catch {
        // Storage can be blocked; the account is already deleted.
      }

      toast.success("Your account has been deleted.");
      await signOut({ redirect: false });
      window.location.href = "/";
    });
  };

  return (
    <form
      className="rounded-2xl border border-red-500/25 bg-night-950/60 p-6"
      onSubmit={handleSubmit}
    >
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
        <ShieldAlert className="h-4 w-4 text-red-300" aria-hidden="true" />
        Delete account
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
        This permanently removes your profile, watchlist, history, playback
        progress, reviews and notifications. This cannot be undone.
      </p>

      {hasPassword ? (
        <>
          <label
            htmlFor="delete-password"
            className="mt-5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted"
          >
            Password
          </label>
          <input
            id="delete-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={pending}
            autoComplete="current-password"
            className="input mt-2"
          />
        </>
      ) : null}

      <label
        htmlFor="delete-confirmation"
        className="mt-5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted"
      >
        Type <span className="text-ink">{username}</span> to confirm
      </label>
      <input
        id="delete-confirmation"
        value={confirmation}
        onChange={(event) => setConfirmation(event.target.value)}
        disabled={pending}
        autoComplete="off"
        className="input mt-2"
      />

      <button
        type="submit"
        disabled={pending}
        className="mt-5 inline-flex items-center gap-2 rounded-full border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-red-300 transition hover:bg-red-500/20 disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        )}
        {pending ? "Deleting…" : "Delete my account"}
      </button>
    </form>
  );
}
