"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Save, ShieldCheck } from "lucide-react";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";
import { adminRolePayloadSchema } from "@/lib/validation/admin";
import { Field, FormAlert } from "../../../_components/Field";
import { saveAdminRole } from "../actions";

const GROUPED_PERMISSIONS = ADMIN_PERMISSIONS.reduce((groups, permission) => {
  const group = groups.find((entry) => entry.name === permission.group);
  if (group) {
    group.items.push(permission);
  } else {
    groups.push({ name: permission.group, items: [permission] });
  }
  return groups;
}, []);

export default function RoleForm({ roleId = null, initialValues }) {
  const router = useRouter();
  const [formError, setFormError] = useState("");
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(adminRolePayloadSchema),
    defaultValues: initialValues,
  });

  const selected = watch("permissionKeys") ?? [];

  const onSubmit = async (values) => {
    setFormError("");
    let result;
    try {
      result = await saveAdminRole({ id: roleId, values });
    } catch {
      setFormError("Could not reach the server. Try again.");
      return;
    }

    if (result?.error) {
      setFormError(result.error);
      return;
    }

    toast.success(roleId ? "Role updated." : "Role created.");
    if (roleId) {
      router.refresh();
    } else {
      router.replace(`/admin/settings/roles/${result.id}`);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      {formError ? <FormAlert>{formError}</FormAlert> : null}

      <section className="surface p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Role name" htmlFor="name" error={errors.name?.message}>
            <input id="name" className="input" {...register("name")} />
          </Field>
          <Field
            label="Key"
            htmlFor="key"
            error={errors.key?.message}
            hint="Leave blank to generate from the role name."
          >
            <input id="key" className="input" {...register("key")} />
          </Field>
          <Field
            label="Description"
            htmlFor="description"
            error={errors.description?.message}
            className="sm:col-span-2"
            hint={`${(watch("description") ?? "").length}/200 characters`}
          >
            <textarea
              id="description"
              rows={2}
              className="input resize-y"
              {...register("description")}
            />
          </Field>
        </div>
      </section>

      <section className="surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">
              Permissions
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Permissions are enforced on the server for every admin page,
              action and API route.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-500/25 bg-gold-500/10 px-3 py-1 text-xs font-semibold text-gold-300">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {selected.length} selected
          </span>
        </div>

        {errors.permissionKeys?.message ? (
          <p className="mt-3 text-xs text-red-300" role="alert">
            {errors.permissionKeys.message}
          </p>
        ) : null}

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          {GROUPED_PERMISSIONS.map((group) => (
            <fieldset
              key={group.name}
              className="rounded-xl border border-white/10 bg-night-900/50 p-4"
            >
              <legend className="px-1 text-[0.62rem] font-semibold uppercase tracking-[0.24em] text-ink-subtle">
                {group.name}
              </legend>
              <div className="mt-2 space-y-1.5">
                {group.items.map((permission) => (
                  <label
                    key={permission.key}
                    className="flex cursor-pointer items-start gap-2.5 rounded-lg px-1.5 py-1 text-sm text-ink-muted transition hover:text-ink"
                  >
                    <input
                      type="checkbox"
                      value={permission.key}
                      className="mt-0.5 h-4 w-4 accent-gold-500"
                      {...register("permissionKeys")}
                    />
                    <span>{permission.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-gold" disabled={isSubmitting}>
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          {roleId ? "Save changes" : "Create role"}
        </button>
        <Link href="/admin/settings/admins" className="btn btn-ghost">
          Cancel
        </Link>
      </div>
    </form>
  );
}
