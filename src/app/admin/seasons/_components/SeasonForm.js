"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { seasonPayloadSchema } from "@/lib/validation/admin";
import { Field, FormAlert, ToggleField } from "../../_components/Field";
import { saveSeason } from "../actions";

const QUARTER_LABELS = {
  WINTER: "Winter",
  SPRING: "Spring",
  SUMMER: "Summer",
  FALL: "Fall",
};

export default function SeasonForm({ seasonId = null, initialValues }) {
  const router = useRouter();
  const [formError, setFormError] = useState("");
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(seasonPayloadSchema),
    defaultValues: initialValues,
  });

  const isCurrent = watch("isCurrent");

  const onSubmit = async (values) => {
    setFormError("");
    let result;
    try {
      result = await saveSeason({ id: seasonId, values });
    } catch {
      setFormError("Could not reach the server. Try again.");
      return;
    }

    if (result?.error) {
      setFormError(result.error);
      return;
    }

    toast.success(seasonId ? "Season updated." : "Season created.");
    if (seasonId) {
      router.refresh();
    } else {
      router.replace(`/admin/seasons/${result.id}`);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      {formError ? <FormAlert>{formError}</FormAlert> : null}

      <section className="surface p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Name"
            htmlFor="name"
            error={errors.name?.message}
            hint="e.g. Winter 2026"
          >
            <input id="name" className="input" {...register("name")} />
          </Field>
          <Field label="Year" htmlFor="year" error={errors.year?.message}>
            <input
              id="year"
              type="number"
              min="1900"
              max="2100"
              className="input"
              {...register("year", { setValueAs: (v) => Number(v) })}
            />
          </Field>
          <Field
            label="Quarter"
            htmlFor="quarter"
            error={errors.quarter?.message}
          >
            <select id="quarter" className="input" {...register("quarter")}>
              {Object.entries(QUARTER_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <div />
          <Field
            label="Starts"
            htmlFor="startsAt"
            error={errors.startsAt?.message}
          >
            <input
              id="startsAt"
              type="date"
              className="input"
              {...register("startsAt")}
            />
          </Field>
          <Field label="Ends" htmlFor="endsAt" error={errors.endsAt?.message}>
            <input
              id="endsAt"
              type="date"
              className="input"
              {...register("endsAt")}
            />
          </Field>
          <div className="sm:col-span-2">
            <ToggleField
              label="Current season"
              hint="Marking this current clears the flag from other seasons."
              htmlFor="isCurrent"
            >
              <input
                id="isCurrent"
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-gold-500"
                checked={Boolean(isCurrent)}
                {...register("isCurrent")}
              />
            </ToggleField>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-gold" disabled={isSubmitting}>
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          {seasonId ? "Save changes" : "Create season"}
        </button>
        <Link href="/admin/seasons" className="btn btn-ghost">
          Cancel
        </Link>
      </div>
    </form>
  );
}
