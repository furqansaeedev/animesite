"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, RadioTower } from "lucide-react";

export default function MediaCheckButton({ mediaId }) {
  const [pending, setPending] = useState(false);

  const check = async () => {
    setPending(true);
    try {
      const response = await fetch(`/api/admin/media/${mediaId}/check`);
      const body = await response.json().catch(() => null);

      if (!response.ok) {
        toast.error(
          body?.error?.message ?? "Could not check this source.",
        );
        return;
      }

      if (body?.data?.reachable) {
        toast.success(
          `Source responded${body.data.status ? ` (${body.data.status})` : ""}.`,
        );
      } else {
        toast.error(
          body?.data?.reason ?? "The source did not respond successfully.",
        );
      }
    } catch {
      toast.error("Could not reach the server. Try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <button
      type="button"
      onClick={check}
      disabled={pending}
      className="btn btn-outline btn-sm"
    >
      {pending ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <RadioTower className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      Check availability
    </button>
  );
}
