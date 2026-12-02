"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, UserRound } from "lucide-react";
import { updateAccount } from "../actions";

export default function AccountForm({ name, username }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [values, setValues] = useState({
    name: name ?? "",
    username: username ?? "",
  });

  const update = (field) => (event) =>
    setValues((current) => ({ ...current, [field]: event.target.value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await updateAccount(values);
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result?.unchanged ? "Nothing to update." : "Account updated.");
      router.refresh();
    });
  };

  return (
    <form className="surface p-6" onSubmit={handleSubmit}>
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
        <UserRound className="h-4 w-4 text-gold-300" aria-hidden="true" />
        Account details
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
        Your username is shown on reviews and lists. Your display name appears
        across your profile.
      </p>

      <label
        htmlFor="settings-name"
        className="mt-5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted"
      >
        Display name
      </label>
      <input
        id="settings-name"
        value={values.name}
        onChange={update("name")}
        disabled={pending}
        maxLength={80}
        autoComplete="name"
        placeholder="How should we address you?"
        className="input mt-2"
      />

      <label
        htmlFor="settings-username"
        className="mt-5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted"
      >
        Username
      </label>
      <input
        id="settings-username"
        value={values.username}
        onChange={update("username")}
        disabled={pending}
        maxLength={24}
        autoComplete="username"
        className="input mt-2"
      />
      <p className="mt-1.5 text-[0.68rem] text-ink-subtle">
        3–24 characters — letters, numbers and underscores only.
      </p>

      <button
        type="submit"
        disabled={pending}
        className="btn btn-gold btn-sm mt-5"
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : null}
        {pending ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}
