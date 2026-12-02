"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { notificationPayloadSchema } from "@/lib/validation/admin";
import { Field, FormAlert, ToggleField } from "../../_components/Field";
import { saveNotification } from "../actions";

const TYPE_LABELS = {
  EPISODE: "Episode release",
  ANNOUNCEMENT: "Announcement",
  ACCOUNT: "Account",
  SYSTEM: "System",
};

const AUDIENCE_LABELS = {
  ALL: "Everyone",
  ADMINS: "Admins only",
  SPECIFIC: "Specific users",
};

export default function NotificationForm({
  notificationId = null,
  initialValues,
  users,
}) {
  const router = useRouter();
  const [formError, setFormError] = useState("");
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(notificationPayloadSchema),
    defaultValues: initialValues,
  });

  const audience = watch("audience");
  const isPublished = watch("isPublished");
  const selectedIds = watch("audienceUserIds") ?? [];

  const toggleUser = (userId) => {
    const next = selectedIds.includes(userId)
      ? selectedIds.filter((id) => id !== userId)
      : [...selectedIds, userId];
    setValue("audienceUserIds", next, { shouldDirty: true });
  };

  const onSubmit = async (values) => {
    setFormError("");
    let result;
    try {
      result = await saveNotification({ id: notificationId, values });
    } catch {
      setFormError("Could not reach the server. Try again.");
      return;
    }

    if (result?.error) {
      setFormError(result.error);
      return;
    }

    toast.success(
      values.isPublished
        ? "Notification saved and published."
        : "Notification saved as draft.",
    );
    if (notificationId) {
      router.refresh();
    } else {
      router.replace(`/admin/notifications/${result.id}`);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      {formError ? <FormAlert>{formError}</FormAlert> : null}

      <section className="surface p-6">
        <h2 className="text-sm font-semibold text-ink">Message</h2>
        <div className="mt-5 grid gap-4">
          <Field label="Title" htmlFor="title" error={errors.title?.message}>
            <input id="title" className="input" {...register("title")} />
          </Field>
          <Field
            label="Message"
            htmlFor="message"
            error={errors.message?.message}
            hint={`${(watch("message") ?? "").length}/1200 characters`}
          >
            <textarea
              id="message"
              rows={4}
              className="input resize-y"
              {...register("message")}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type" htmlFor="type" error={errors.type?.message}>
              <select id="type" className="input" {...register("type")}>
                {Object.entries(TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label="Link (optional)"
              htmlFor="linkUrl"
              error={errors.linkUrl?.message}
              hint="A site path like /anime/example or a full URL."
            >
              <input
                id="linkUrl"
                className="input"
                placeholder="/schedule"
                {...register("linkUrl")}
              />
            </Field>
          </div>
        </div>
      </section>

      <section className="surface p-6">
        <h2 className="text-sm font-semibold text-ink">Audience</h2>
        <div className="mt-5 grid gap-4">
          <Field
            label="Who receives this?"
            htmlFor="audience"
            error={errors.audience?.message}
          >
            <select id="audience" className="input" {...register("audience")}>
              {Object.entries(AUDIENCE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>

          {audience === "SPECIFIC" ? (
            <div>
              <p className="filter-label">Recipients</p>
              {users.length ? (
                <div className="max-h-64 overflow-y-auto rounded-xl border border-white/10 bg-night-900/50 p-2">
                  <div className="grid gap-1 sm:grid-cols-2">
                    {users.map((user) => (
                      <label
                        key={user.id}
                        className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-ink-muted transition hover:bg-white/5 hover:text-ink"
                      >
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-gold-500"
                          checked={selectedIds.includes(user.id)}
                          onChange={() => toggleUser(user.id)}
                        />
                        <span className="min-w-0 truncate">
                          {user.name || user.username}
                          <span className="text-ink-subtle">
                            {" "}
                            @{user.username}
                            {user.role === "ADMIN" ? " · admin" : ""}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-ink-subtle">No users available.</p>
              )}
              {errors.audienceUserIds?.message ? (
                <p className="mt-1.5 text-xs text-red-300" role="alert">
                  {errors.audienceUserIds.message}
                </p>
              ) : null}
            </div>
          ) : null}

          <ToggleField
            label="Publish now"
            hint="Publishing delivers this notification to the selected audience instantly. Drafts are never delivered."
            htmlFor="isPublished"
          >
            <input
              id="isPublished"
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-gold-500"
              checked={Boolean(isPublished)}
              {...register("isPublished")}
            />
          </ToggleField>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-gold" disabled={isSubmitting}>
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          {notificationId ? "Save changes" : "Create notification"}
        </button>
        <Link href="/admin/notifications" className="btn btn-ghost">
          Cancel
        </Link>
      </div>
    </form>
  );
}
