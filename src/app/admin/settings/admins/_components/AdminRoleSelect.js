"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Loader2 } from "lucide-react";
import { assignAdminRole } from "../actions";

export default function AdminRoleSelect({
  userId,
  currentRoleId = null,
  roles = [],
  isSelf = false,
}) {
  const router = useRouter();
  const initial = currentRoleId ?? "";
  const [selected, setSelected] = useState(initial);
  const [pending, setPending] = useState(false);

  if (isSelf) {
    return (
      <span className="text-xs text-ink-subtle">
        You cannot change your own role.
      </span>
    );
  }

  const save = async () => {
    setPending(true);
    try {
      const result = await assignAdminRole({
        userId,
        adminRoleId: selected || null,
      });
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Admin role updated.");
      router.refresh();
    } catch {
      toast.error("Could not reach the server. Try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        value={selected}
        onChange={(event) => setSelected(event.target.value)}
        className="input w-48"
        aria-label="Admin role"
      >
        <option value="">Super admin (all permissions)</option>
        {roles.map((role) => (
          <option key={role.id} value={role.id}>
            {role.name}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={save}
        disabled={pending || selected === initial}
        className="btn btn-outline btn-sm"
      >
        {pending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        Save
      </button>
    </div>
  );
}
