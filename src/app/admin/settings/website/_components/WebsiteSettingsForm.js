"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { websiteSettingsSchema } from "@/lib/validation/admin";
import { Field, FormAlert, ToggleField } from "../../../_components/Field";
import { saveWebsiteSettings } from "../actions";

export default function WebsiteSettingsForm({ initialValues }) {
  const router = useRouter();
  const [formError, setFormError] = useState("");
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(websiteSettingsSchema),
    defaultValues: initialValues,
  });

  const onSubmit = async (values) => {
    setFormError("");
    let result;
    try {
      result = await saveWebsiteSettings(values);
    } catch {
      setFormError("Could not reach the server. Try again.");
      return;
    }

    if (result?.error) {
      setFormError(result.error);
      return;
    }

    toast.success("Website settings saved.");
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      {formError ? <FormAlert>{formError}</FormAlert> : null}

      <section className="surface p-6">
        <h2 className="font-display text-lg font-semibold text-ink">
          Identity
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          The name and copy used across the site.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Site name" htmlFor="siteName" error={errors.siteName?.message}>
            <input id="siteName" className="input" {...register("siteName")} />
          </Field>
          <Field label="Tagline" htmlFor="tagline" error={errors.tagline?.message}>
            <input id="tagline" className="input" {...register("tagline")} />
          </Field>
          <Field
            label="Description"
            htmlFor="description"
            error={errors.description?.message}
            className="sm:col-span-2"
            hint={`${(watch("description") ?? "").length}/600 characters`}
          >
            <textarea
              id="description"
              rows={3}
              className="input resize-y"
              {...register("description")}
            />
          </Field>
          <Field
            label="Logo URL"
            htmlFor="logoUrl"
            error={errors.logoUrl?.message}
            hint="Site path or public image URL."
          >
            <input
              id="logoUrl"
              className="input"
              placeholder="https://…"
              {...register("logoUrl")}
            />
          </Field>
          <Field
            label="Favicon URL"
            htmlFor="faviconUrl"
            error={errors.faviconUrl?.message}
          >
            <input
              id="faviconUrl"
              className="input"
              placeholder="https://…"
              {...register("faviconUrl")}
            />
          </Field>
        </div>
      </section>

      <section className="surface p-6">
        <h2 className="font-display text-lg font-semibold text-ink">
          SEO and sharing
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Defaults used for page titles and social previews.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field
            label="SEO title"
            htmlFor="seoTitle"
            error={errors.seoTitle?.message}
            hint={`${(watch("seoTitle") ?? "").length}/70 characters`}
          >
            <input id="seoTitle" className="input" {...register("seoTitle")} />
          </Field>
          <Field
            label="Open Graph image URL"
            htmlFor="ogImageUrl"
            error={errors.ogImageUrl?.message}
          >
            <input
              id="ogImageUrl"
              className="input"
              placeholder="https://…"
              {...register("ogImageUrl")}
            />
          </Field>
          <Field
            label="SEO description"
            htmlFor="seoDescription"
            error={errors.seoDescription?.message}
            className="sm:col-span-2"
            hint={`${(watch("seoDescription") ?? "").length}/170 characters`}
          >
            <textarea
              id="seoDescription"
              rows={2}
              className="input resize-y"
              {...register("seoDescription")}
            />
          </Field>
        </div>
      </section>

      <section className="surface p-6">
        <h2 className="font-display text-lg font-semibold text-ink">
          Contact and social
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field
            label="Contact email"
            htmlFor="contactEmail"
            error={errors.contactEmail?.message}
          >
            <input
              id="contactEmail"
              type="email"
              className="input"
              {...register("contactEmail")}
            />
          </Field>
          <div className="hidden sm:block" />
          <Field label="X" htmlFor="social-x" error={errors.socialLinks?.x?.message}>
            <input
              id="social-x"
              className="input"
              placeholder="https://x.com/…"
              {...register("socialLinks.x")}
            />
          </Field>
          <Field
            label="Instagram"
            htmlFor="social-instagram"
            error={errors.socialLinks?.instagram?.message}
          >
            <input
              id="social-instagram"
              className="input"
              placeholder="https://instagram.com/…"
              {...register("socialLinks.instagram")}
            />
          </Field>
          <Field
            label="YouTube"
            htmlFor="social-youtube"
            error={errors.socialLinks?.youtube?.message}
          >
            <input
              id="social-youtube"
              className="input"
              placeholder="https://youtube.com/…"
              {...register("socialLinks.youtube")}
            />
          </Field>
          <Field
            label="Discord"
            htmlFor="social-discord"
            error={errors.socialLinks?.discord?.message}
          >
            <input
              id="social-discord"
              className="input"
              placeholder="https://discord.gg/…"
              {...register("socialLinks.discord")}
            />
          </Field>
          <Field
            label="TikTok"
            htmlFor="social-tiktok"
            error={errors.socialLinks?.tiktok?.message}
          >
            <input
              id="social-tiktok"
              className="input"
              placeholder="https://tiktok.com/…"
              {...register("socialLinks.tiktok")}
            />
          </Field>
        </div>
      </section>

      <section className="surface p-6">
        <h2 className="font-display text-lg font-semibold text-ink">
          Availability
        </h2>
        <div className="mt-5">
          <ToggleField
            label="Maintenance mode"
            hint="Signals planned maintenance. The dashboard system status reflects this value."
            htmlFor="maintenanceMode"
          >
            <input
              id="maintenanceMode"
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-gold-500"
              {...register("maintenanceMode")}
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
          Save settings
        </button>
        <Link href="/admin" className="btn btn-ghost">
          Back to dashboard
        </Link>
      </div>
    </form>
  );
}
