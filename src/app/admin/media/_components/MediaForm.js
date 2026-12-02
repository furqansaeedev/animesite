"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { mediaPayloadSchema } from "@/lib/validation/admin";
import { Field, FormAlert, ToggleField } from "../../_components/Field";
import { saveMedia } from "../actions";
import MediaCheckButton from "./MediaCheckButton";

export const MEDIA_KIND_LABELS = {
  MP4: "MP4 file",
  HLS: "HLS playlist",
  EMBED: "Embedded player",
};

export const QUALITY_LABELS = {
  Q240: "240p",
  Q360: "360p",
  Q720: "720p",
  Q1080: "1080p",
  UNKNOWN: "Unknown",
};

function numberRegister(register, name) {
  return register(name, {
    setValueAs: (value) =>
      value === "" || value === null || value === undefined
        ? null
        : Number(value),
  });
}

export default function MediaForm({
  mediaId = null,
  initialValues,
  episodeOptions,
}) {
  const router = useRouter();
  const [formError, setFormError] = useState("");
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(mediaPayloadSchema),
    defaultValues: initialValues,
  });

  const isPublished = watch("isPublished");
  const isDownloadable = watch("isDownloadable");

  const onSubmit = async (values) => {
    setFormError("");
    let result;
    try {
      result = await saveMedia({ id: mediaId, values });
    } catch {
      setFormError("Could not reach the server. Try again.");
      return;
    }

    if (result?.error) {
      setFormError(result.error);
      return;
    }

    toast.success(mediaId ? "Source updated." : "Source created.");
    if (mediaId) {
      router.refresh();
    } else {
      router.replace(`/admin/media/${result.id}`);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      {formError ? <FormAlert>{formError}</FormAlert> : null}

      <section className="surface p-6">
        <h2 className="text-sm font-semibold text-ink">Source details</h2>
        <p className="mt-1 text-xs text-ink-subtle">
          Only your own MP4 files, HLS playlists or authorized embedded players
          are permitted. Paste a Backblaze B2 object key or an http(s) URL —
          nothing is uploaded from here.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field
            label="Episode"
            htmlFor="episodeId"
            error={errors.episodeId?.message}
            className="sm:col-span-2"
          >
            <select
              id="episodeId"
              className="input"
              {...register("episodeId")}
            >
              <option value="">Choose episode</option>
              {episodeOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="URL or storage key"
            htmlFor="url"
            error={errors.url?.message}
            className="sm:col-span-2"
            hint="Use a permanent B2 key such as aime/episodes/show/episode-01/1080p.mp4, or a direct http(s) URL."
          >
            <input
              id="url"
              className="input font-mono text-xs"
              placeholder="aime/episodes/… or https://…"
              {...register("url")}
            />
          </Field>
          <Field label="Kind" htmlFor="kind" error={errors.kind?.message}>
            <select id="kind" className="input" {...register("kind")}>
              {Object.entries(MEDIA_KIND_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Quality"
            htmlFor="quality"
            error={errors.quality?.message}
          >
            <select id="quality" className="input" {...register("quality")}>
              {Object.entries(QUALITY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Label"
            htmlFor="label"
            error={errors.label?.message}
          >
            <input
              id="label"
              className="input"
              placeholder="e.g. 1080p HLS"
              {...register("label")}
            />
          </Field>
          <Field
            label="Duration (seconds)"
            htmlFor="durationSeconds"
            error={errors.durationSeconds?.message}
          >
            <input
              id="durationSeconds"
              type="number"
              min="1"
              className="input"
              {...numberRegister(register, "durationSeconds")}
            />
          </Field>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <ToggleField
            label="Published"
            hint="Published sources are playable from the watch page."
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
          <ToggleField
            label="Allow downloads"
            hint="Only enable for files you are authorized to distribute."
            htmlFor="isDownloadable"
          >
            <input
              id="isDownloadable"
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-gold-500"
              checked={Boolean(isDownloadable)}
              {...register("isDownloadable")}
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
          {mediaId ? "Save changes" : "Create source"}
        </button>
        <Link href="/admin/media" className="btn btn-ghost">
          Cancel
        </Link>
        {mediaId ? <MediaCheckButton mediaId={mediaId} /> : null}
      </div>
    </form>
  );
}
