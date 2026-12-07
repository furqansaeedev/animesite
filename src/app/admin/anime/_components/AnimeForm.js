"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Save, Upload } from "lucide-react";
import { animePayloadSchema, ANIME_STATUSES, ANIME_TYPES } from "@/lib/validation/admin";
import { Field, FormAlert, ToggleField } from "../../_components/Field";
import { saveAnime } from "../actions";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

function ImageUpload({ kind, onUploaded }) {
  const inputRef = useRef(null);
  const [pending, setPending] = useState(false);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!IMAGE_TYPES.includes(file.type)) {
      toast.error("Use a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Images must be 5 MB or smaller.");
      return;
    }

    setPending(true);
    const formData = new FormData();
    formData.set("kind", kind);
    formData.set("image", file);
    try {
      const response = await fetch("/api/admin/uploads/catalog-image", {
        method: "POST",
        body: formData,
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.data?.url) {
        toast.error(payload?.error?.message ?? "Could not upload the image.");
        return;
      }
      onUploaded(payload.data.url);
      toast.success("Image uploaded.");
    } catch {
      toast.error("Could not upload the image. Try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        className="sr-only"
        onChange={handleFile}
        disabled={pending}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={pending}
        className="inline-flex items-center gap-1.5 text-[0.68rem] font-semibold text-gold-300 transition hover:text-gold-200 disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
        ) : (
          <Upload className="h-3 w-3" aria-hidden="true" />
        )}
        {pending ? "Uploading…" : "Upload image"}
      </button>
    </>
  );
}

const TYPE_LABELS = {
  TV: "TV series",
  MOVIE: "Movie",
  OVA: "OVA",
  ONA: "ONA",
  SPECIAL: "Special",
};

const STATUS_LABELS = {
  ONGOING: "Ongoing",
  COMPLETED: "Completed",
  UPCOMING: "Upcoming",
  HIATUS: "Hiatus",
};

function numberRegister(register, name) {
  return register(name, {
    setValueAs: (value) =>
      value === "" || value === null || value === undefined
        ? null
        : Number(value),
  });
}

export default function AnimeForm({
  animeId = null,
  initialValues,
  genres,
  seasons,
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
    resolver: zodResolver(animePayloadSchema),
    defaultValues: initialValues,
  });

  const genreIds = watch("genreIds") ?? [];
  const posterUrl = watch("posterUrl");
  const bannerUrl = watch("bannerUrl");
  const thumbnailUrl = watch("thumbnailUrl");
  const isFeatured = watch("isFeatured");
  const isPublished = watch("isPublished");

  const toggleGenre = (genreId) => {
    const next = genreIds.includes(genreId)
      ? genreIds.filter((id) => id !== genreId)
      : [...genreIds, genreId];
    setValue("genreIds", next, { shouldDirty: true });
  };

  const onSubmit = async (values) => {
    setFormError("");
    let result;
    try {
      result = await saveAnime({ id: animeId, values });
    } catch {
      setFormError("Could not reach the server. Try again.");
      return;
    }

    if (result?.error) {
      setFormError(result.error);
      return;
    }

    toast.success(animeId ? "Anime updated." : "Anime created.");
    if (animeId) {
      router.refresh();
    } else {
      router.replace(`/admin/anime/${result.id}`);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      {formError ? <FormAlert>{formError}</FormAlert> : null}

      <section className="surface p-6">
        <h2 className="text-sm font-semibold text-ink">Details</h2>
        <p className="mt-1 text-xs text-ink-subtle">
          Core catalog information shown across AIME.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Title" htmlFor="title" error={errors.title?.message}>
            <input id="title" className="input" {...register("title")} />
          </Field>
          <Field
            label="Native title"
            htmlFor="nativeTitle"
            error={errors.nativeTitle?.message}
            hint="Original Japanese or source-language title."
          >
            <input
              id="nativeTitle"
              className="input"
              {...register("nativeTitle")}
            />
          </Field>
          <Field
            label="Slug"
            htmlFor="slug"
            error={errors.slug?.message}
            hint="Leave blank to generate from the title."
          >
            <input id="slug" className="input" {...register("slug")} />
          </Field>
          <Field
            label="Studio"
            htmlFor="studio"
            error={errors.studio?.message}
          >
            <input id="studio" className="input" {...register("studio")} />
          </Field>
          <Field
            label="Synopsis"
            htmlFor="synopsis"
            error={errors.synopsis?.message}
            className="sm:col-span-2"
          >
            <textarea
              id="synopsis"
              rows={5}
              className="input resize-y"
              {...register("synopsis")}
            />
          </Field>
          <Field label="Type" htmlFor="type" error={errors.type?.message}>
            <select id="type" className="input" {...register("type")}>
              {ANIME_TYPES.map((type) => (
                <option key={type} value={type}>
                  {TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Status"
            htmlFor="status"
            error={errors.status?.message}
          >
            <select id="status" className="input" {...register("status")}>
              {ANIME_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Release year"
            htmlFor="releaseYear"
            error={errors.releaseYear?.message}
          >
            <input
              id="releaseYear"
              type="number"
              min="1900"
              max="2100"
              className="input"
              {...numberRegister(register, "releaseYear")}
            />
          </Field>
          <Field
            label="Rating (0–10)"
            htmlFor="rating"
            error={errors.rating?.message}
          >
            <input
              id="rating"
              type="number"
              min="0"
              max="10"
              step="0.1"
              className="input"
              {...numberRegister(register, "rating")}
            />
          </Field>
          <Field
            label="Total episodes"
            htmlFor="totalEpisodes"
            error={errors.totalEpisodes?.message}
          >
            <input
              id="totalEpisodes"
              type="number"
              min="1"
              max="5000"
              className="input"
              {...numberRegister(register, "totalEpisodes")}
            />
          </Field>
        </div>
      </section>

      <section className="surface p-6">
        <h2 className="text-sm font-semibold text-ink">Media images</h2>
        <p className="mt-1 text-xs text-ink-subtle">
          Upload a JPG, PNG or WebP up to 5 MB, or paste a site path such as
          /images/anime/poster.jpg or a public https image URL.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field
            label="Poster URL (required)"
            htmlFor="posterUrl"
            error={errors.posterUrl?.message}
          >
            <div className="space-y-2">
              <input
                id="posterUrl"
                className="input"
                placeholder="/images/… or https://…"
                {...register("posterUrl")}
              />
              <ImageUpload
                kind="poster"
                onUploaded={(url) =>
                  setValue("posterUrl", url, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              />
            </div>
          </Field>
          <Field
            label="Banner URL"
            htmlFor="bannerUrl"
            error={errors.bannerUrl?.message}
          >
            <div className="space-y-2">
              <input
                id="bannerUrl"
                className="input"
                placeholder="https://…"
                {...register("bannerUrl")}
              />
              <ImageUpload
                kind="banner"
                onUploaded={(url) =>
                  setValue("bannerUrl", url, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              />
            </div>
          </Field>
          <Field
            label="Thumbnail URL"
            htmlFor="thumbnailUrl"
            error={errors.thumbnailUrl?.message}
            className="sm:col-span-2"
          >
            <div className="space-y-2">
              <input
                id="thumbnailUrl"
                className="input"
                placeholder="https://…"
                {...register("thumbnailUrl")}
              />
              <ImageUpload
                kind="thumbnail"
                onUploaded={(url) =>
                  setValue("thumbnailUrl", url, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              />
            </div>
          </Field>
          {posterUrl ? (
            <div>
              <p className="filter-label">Poster preview</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={posterUrl}
                alt="Poster preview"
                className="h-44 w-32 rounded-xl border border-white/10 object-cover"
              />
            </div>
          ) : null}
          {bannerUrl ? (
            <div>
              <p className="filter-label">Banner preview</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={bannerUrl}
                alt="Banner preview"
                className="h-28 w-full max-w-sm rounded-xl border border-white/10 object-cover"
              />
            </div>
          ) : null}
          {thumbnailUrl ? (
            <div className="sm:col-span-2">
              <p className="filter-label">Thumbnail preview</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumbnailUrl}
                alt="Thumbnail preview"
                className="h-24 w-40 rounded-xl border border-white/10 object-cover"
              />
            </div>
          ) : null}
        </div>
      </section>

      <section className="surface p-6">
        <h2 className="text-sm font-semibold text-ink">
          Classification &amp; publishing
        </h2>
        <p className="mt-1 text-xs text-ink-subtle">
          Assign genres and a season, then choose how this title appears.
        </p>

        <div className="mt-5">
          <p className="filter-label">Genres</p>
          {genres.length ? (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {genres.map((genre) => (
                <label
                  key={genre.id}
                  className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-white/10 bg-night-900/50 px-3 py-2 text-sm text-ink-muted transition hover:border-gold-500/30 hover:text-ink"
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-gold-500"
                    checked={genreIds.includes(genre.id)}
                    onChange={() => toggleGenre(genre.id)}
                  />
                  {genre.name}
                </label>
              ))}
            </div>
          ) : (
            <p className="text-xs text-ink-subtle">
              No genres exist yet. Create genres from the Genres page first.
            </p>
          )}
          {errors.genreIds?.message ? (
            <p className="mt-1.5 text-xs text-red-300" role="alert">
              {errors.genreIds.message}
            </p>
          ) : null}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field
            label="Season"
            htmlFor="seasonId"
            error={errors.seasonId?.message}
          >
            <select id="seasonId" className="input" {...register("seasonId")}>
              <option value="">No season</option>
              {seasons.map((season) => (
                <option key={season.id} value={season.id}>
                  {season.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid gap-3">
            <ToggleField
              label="Featured on homepage"
              hint="Featured titles appear in the homepage spotlight."
              htmlFor="isFeatured"
            >
              <input
                id="isFeatured"
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-gold-500"
                checked={Boolean(isFeatured)}
                {...register("isFeatured")}
              />
            </ToggleField>
            <ToggleField
              label="Published"
              hint="Only published anime are visible to visitors."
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
        <h2 className="text-sm font-semibold text-ink">SEO</h2>
        <p className="mt-1 text-xs text-ink-subtle">
          Optional overrides for search engines and link previews.
        </p>
        <div className="mt-5 grid gap-4">
          <Field
            label="SEO title"
            htmlFor="seoTitle"
            error={errors.seoTitle?.message}
            hint={`${(watch("seoTitle") ?? "").length}/70 characters`}
          >
            <input id="seoTitle" className="input" {...register("seoTitle")} />
          </Field>
          <Field
            label="SEO description"
            htmlFor="seoDescription"
            error={errors.seoDescription?.message}
            hint={`${(watch("seoDescription") ?? "").length}/170 characters`}
          >
            <textarea
              id="seoDescription"
              rows={3}
              className="input resize-y"
              {...register("seoDescription")}
            />
          </Field>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="btn btn-gold"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          {animeId ? "Save changes" : "Create anime"}
        </button>
        <Link href="/admin/anime" className="btn btn-ghost">
          Cancel
        </Link>
      </div>
    </form>
  );
}
