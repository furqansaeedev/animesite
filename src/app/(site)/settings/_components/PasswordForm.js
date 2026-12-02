"use client";

import { useState, useTransition } from "react";
import { signOut } from "next-auth/react";
import { toast } from "sonner";
import { KeyRound, Loader2 } from "lucide-react";
import { changePassword } from "../actions";

export default function PasswordForm() {
  const [pending, startTransition] = useTransition();
  const [values, setValues] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const update = (field) => (event) =>
    setValues((current) => ({ ...current, [field]: event.target.value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    if (values.newPassword !== values.confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }
    startTransition(async () => {
      const result = await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      // Changing the password revokes every existing session, including this
      // one, so sign out cleanly instead of waiting for the next request to fail.
      toast.success("Password updated. Sign in again with your new password.");
      setValues({ currentPassword: "", newPassword: "", confirmPassword: "" });
      await signOut({ redirect: false });
      window.location.href = "/login";
    });
  };

  return (
    <form className="surface p-6" onSubmit={handleSubmit}>
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
        <KeyRound className="h-4 w-4 text-gold-300" aria-hidden="true" />
        Change password
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
        Use at least 8 characters with a letter and a number.
      </p>

      <label
        htmlFor="current-password"
        className="mt-5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted"
      >
        Current password
      </label>
      <input
        id="current-password"
        type="password"
        value={values.currentPassword}
        onChange={update("currentPassword")}
        disabled={pending}
        autoComplete="current-password"
        className="input mt-2"
      />

      <label
        htmlFor="new-password"
        className="mt-5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted"
      >
        New password
      </label>
      <input
        id="new-password"
        type="password"
        value={values.newPassword}
        onChange={update("newPassword")}
        disabled={pending}
        autoComplete="new-password"
        className="input mt-2"
      />

      <label
        htmlFor="confirm-password"
        className="mt-5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted"
      >
        Confirm new password
      </label>
      <input
        id="confirm-password"
        type="password"
        value={values.confirmPassword}
        onChange={update("confirmPassword")}
        disabled={pending}
        autoComplete="new-password"
        className="input mt-2"
      />

      <button
        type="submit"
        disabled={pending}
        className="btn btn-outline btn-sm mt-5"
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : null}
        {pending ? "Updating…" : "Update password"}
      </button>
    </form>
  );
}
