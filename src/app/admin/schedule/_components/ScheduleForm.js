"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { schedulePayloadSchema } from "@/lib/validation/admin";
import { Field, FormAlert, ToggleField } from "../../_components/Field";
import { saveSchedule } from "../actions";

const WEEKDAYS = [
  ["MONDAY", "Monday"],
  ["TUESDAY", "Tuesday"],
  ["WEDNESDAY", "Wednesday"],
  ["THURSDAY", "Thursday"],
  ["FRIDAY", "Friday"],
  ["SATURDAY", "Saturday"],
  ["SUNDAY", "Sunday"],
];

export default function ScheduleForm({
  scheduleId = null,
  initialValues,
  animeOptions,
}) {
  const router = useRouter();
  const [formError, setFormError] = useState("");
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schedulePayloadSchema),
    defaultValues: initialValues,
  });

  const isActive = watch("isActive");

  const onSubmit = async (values) => {
    setFormError("");
    let result;
    try {
      result = await saveSchedule({ id: scheduleId, values });
    } catch {
      setFormError("Could not reach the server. Try again.");
      return;
    }

    if (result?.error) {
      setFormError(result.error);
      return;
    }

    toast.success(scheduleId ? "Schedule updated." : "Schedule created.");
    if (scheduleId) {
      router.refresh();
    } else {
      router.replace(`/admin/schedule/${result.id}`);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      {formError ? <FormAlert>{formError}</FormAlert> : null}

      <section className="surface p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Anime"
            htmlFor="animeId"
            error={errors.animeId?.message}
            className="sm:col-span-2"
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
            label="Release day"
            htmlFor="dayOfWeek"
            error={errors.dayOfWeek?.message}
          >
            <select id="dayOfWeek" className="input" {...register("dayOfWeek")}>
              {WEEKDAYS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Release time"
            htmlFor="releaseTime"
            error={errors.releaseTime?.message}
            hint="24-hour time, e.g. 18:30"
          >
            <input
              id="releaseTime"
              type="time"
              className="input"
              {...register("releaseTime")}
            />
          </Field>
          <Field
            label="Timezone"
            htmlFor="timezone"
            error={errors.timezone?.message}
            hint="IANA timezone such as Asia/Tokyo or UTC."
          >
            <input
              id="timezone"
              className="input"
              placeholder="UTC"
              {...register("timezone")}
            />
          </Field>
          <Field
            label="Next episode number"
            htmlFor="nextEpisodeNumber"
            error={errors.nextEpisodeNumber?.message}
          >
            <input
              id="nextEpisodeNumber"
              type="number"
              min="1"
              className="input"
              {...register("nextEpisodeNumber", {
                setValueAs: (value) =>
                  value === "" || value === null || value === undefined
                    ? null
                    : Number(value),
              })}
            />
          </Field>
          <div className="sm:col-span-2">
            <ToggleField
              label="Active"
              hint="Active schedules appear on the public schedule page."
              htmlFor="isActive"
            >
              <input
                id="isActive"
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-gold-500"
                checked={Boolean(isActive)}
                {...register("isActive")}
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
          {scheduleId ? "Save changes" : "Create schedule"}
        </button>
        <Link href="/admin/schedule" className="btn btn-ghost">
          Cancel
        </Link>
      </div>
    </form>
  );
}
