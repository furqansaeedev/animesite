"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { episodePayloadSchema } from "@/lib/validation/admin";
import { Field, FormAlert, ToggleField } from "../../_components/Field";
import { saveEpisode } from "../actions";

const MEDIA_KIND_LABELS = {
  MP4: "MP4 file",
  HLS: "HLS stream (.m3u8)",
  EMBED: "Embedded player",
};

const QUALITY_LABELS = {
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

export default function EpisodeForm({
  episodeId = null,
  initialValues,
  animeOptions,
  mediaAssets = [],
}) {
  const router = useRouter();
  const [formError, setFormError] = useState("");
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(episodePayloadSchema),
    defaultValues: initialValues,
  });

  const isPublished = watch("isPublished");
  const sourceKind = watch("sourceKind");

  const onSubmit = async (values) => {
    setFormError("");
    let result;
    try {
      result = await saveEpisode({ id: episodeId, values });
    } catch {
      setFormError("Could not reach the server. Try again.");
      return;
    }

    if (result?.error) {
      setFormError(result.error);
      return;
    }

    toast.success(episodeId ? "Episode updated." : "Episode created.");
    if (episodeId) {
      router.refresh();
    } else {
      router.replace(`/admin/episodes/${result.id}`);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      {formError ? <FormAlert>{formError}</FormAlert> : null}

      <section className="surface p-6">
        <h2 className="text-sm font-semibold text-ink">Episode details</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field
            label="Anime"
            htmlFor="animeId"
            error={errors.animeId?.message}
          >
            <select id="animeId" className="input" {...register("animeId")}>
              <option value="">Choose anime</option>
              {animeOptions.map((anime) => (
                <option key={anime.id} value={anime.id}>
                  {anime.title}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Episode number"
            htmlFor="number"
            error={errors.number?.message}
          >
            <input
              id="number"
              type="number"
              min="1"
              className="input"
              {...numberRegister(register, "number")}
            />
          </Field>
          <Field
            label="Title"
            htmlFor="title"
            error={errors.title?.message}
            className="sm:col-span-2"
          >
            <input id="title" className="input" {...register("title")} />
          </Field>
          <Field
            label="Synopsis"
            htmlFor="synopsis"
            error={errors.synopsis?.message}
            className="sm:col-span-2"
          >
            <textarea
              id="synopsis"
              rows={4}
              className="input resize-y"
              {...register("synopsis")}
            />
          </Field>
          <Field
            label="Thumbnail URL"
            htmlFor="thumbnailUrl"
            error={errors.thumbnailUrl?.message}
          >
            <input
              id="thumbnailUrl"
              className="input"
              placeholder="/images/… or https://…"
              {...register("thumbnailUrl")}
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
          <Field
            label="Air date"
            htmlFor="airDate"
            error={errors.airDate?.message}
          >
            <input
              id="airDate"
              type="date"
              className="input"
              {...register("airDate")}
            />
          </Field>
          <Field
            label="Air time (UTC)"
            htmlFor="airTime"
            error={errors.airTime?.message}
            hint="Optional. Leave blank to keep 00:00."
          >
            <input
              id="airTime"
              type="time"
              className="input"
              {...register("airTime")}
            />
          </Field>
          <div className="flex items-end">
            <ToggleField
              label="Published"
              hint="Only published episodes are playable on the site."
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
        </div>
      </section>

      <section className="surface p-6">
        <h2 className="text-sm font-semibold text-ink">Video source</h2>
        <p className="mt-1 text-xs text-ink-subtle">
          Adds or replaces a published media source for this episode. Paste the
          permanent Backblaze B2 object key (for example
          aime/episodes/show/episode-01/720p.mp4) or an http(s) URL.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field
            label="Source URL or key"
            htmlFor="sourceUrl"
            error={errors.sourceUrl?.message}
            className="sm:col-span-2"
            hint="Leave blank to keep existing sources unchanged."
          >
            <input
              id="sourceUrl"
              className="input"
              placeholder="aime/episodes/… or https://…"
              {...register("sourceUrl")}
            />
          </Field>
          <Field
            label="Source kind"
            htmlFor="sourceKind"
            error={errors.sourceKind?.message}
          >
            <select id="sourceKind" className="input" {...register("sourceKind")}>
              {Object.entries(MEDIA_KIND_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Quality"
            htmlFor="sourceQuality"
            error={errors.sourceQuality?.message}
          >
            <select
              id="sourceQuality"
              className="input"
              {...register("sourceQuality")}
            >
              {Object.entries(QUALITY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Source label"
            htmlFor="sourceLabel"
            error={errors.sourceLabel?.message}
            className="sm:col-span-2"
            hint={
              sourceKind === "HLS"
                ? "HLS sources should point to the .m3u8 playlist."
                : undefined
            }
          >
            <input
              id="sourceLabel"
              className="input"
              placeholder="e.g. 720p MP4"
              {...register("sourceLabel")}
            />
          </Field>
        </div>

        {mediaAssets.length ? (
          <div className="mt-5 rounded-xl border border-white/5 bg-white/[0.02] p-4">
            <p className="text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-ink-subtle">
              Existing sources
            </p>
            <ul className="mt-2 space-y-1.5">
              {mediaAssets.map((asset) => (
                <li
                  key={asset.id}
                  className="flex flex-wrap items-center gap-2 text-xs text-ink-muted"
                >
                  <span className="font-semibold text-gold-200">
                    {asset.kind} · {QUALITY_LABELS[asset.quality]}
                  </span>
                  <span className="truncate font-mono text-[0.68rem] text-ink-subtle">
                    {asset.url}
                  </span>
                  <span
                    className={
                      asset.isPublished ? "text-emerald-300" : "text-ink-subtle"
                    }
                  >
                    {asset.isPublished ? "published" : "draft"}
                  </span>
                  <Link
                    href={`/admin/media/${asset.id}`}
                    className="text-gold-300 hover:text-gold-200"
                  >
                    Manage
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-gold" disabled={isSubmitting}>
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          {episodeId ? "Save changes" : "Create episode"}
        </button>
        <Link href="/admin/episodes" className="btn btn-ghost">
          Cancel
        </Link>
      </div>
    </form>
  );
}
