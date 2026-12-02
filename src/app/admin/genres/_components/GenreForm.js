"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { genrePayloadSchema } from "@/lib/validation/admin";
import { Field, FormAlert } from "../../_components/Field";
import { saveGenre } from "../actions";

export default function GenreForm({ genreId = null, initialValues }) {
  const router = useRouter();
  const [formError, setFormError] = useState("");
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(genrePayloadSchema),
    defaultValues: initialValues,
  });

  const onSubmit = async (values) => {
    setFormError("");
    let result;
    try {
      result = await saveGenre({ id: genreId, values });
    } catch {
      setFormError("Could not reach the server. Try again.");
      return;
    }

    if (result?.error) {
      setFormError(result.error);
      return;
    }

    toast.success(genreId ? "Genre updated." : "Genre created.");
    if (genreId) {
      router.refresh();
    } else {
      router.replace(`/admin/genres/${result.id}`);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      {formError ? <FormAlert>{formError}</FormAlert> : null}

      <section className="surface p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="name" error={errors.name?.message}>
            <input id="name" className="input" {...register("name")} />
          </Field>
          <Field
            label="Slug"
            htmlFor="slug"
            error={errors.slug?.message}
            hint="Leave blank to generate from the name."
          >
            <input id="slug" className="input" {...register("slug")} />
          </Field>
          <Field
            label="Description"
            htmlFor="description"
            error={errors.description?.message}
            className="sm:col-span-2"
            hint={`${(watch("description") ?? "").length}/300 characters`}
          >
            <textarea
              id="description"
              rows={3}
              className="input resize-y"
              {...register("description")}
            />
          </Field>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-gold" disabled={isSubmitting}>
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          {genreId ? "Save changes" : "Create genre"}
        </button>
        <Link href="/admin/genres" className="btn btn-ghost">
          Cancel
        </Link>
      </div>
    </form>
  );
}
