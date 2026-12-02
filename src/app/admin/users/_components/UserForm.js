"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { userUpdateSchema } from "@/lib/validation/admin";
import { Field, FormAlert, ToggleField } from "../../_components/Field";
import { updateUser } from "../actions";

export default function UserForm({
  userId,
  initialValues,
  adminRoles,
  canManageAdmins,
  isSelf,
}) {
  const router = useRouter();
  const [formError, setFormError] = useState("");
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(userUpdateSchema),
    defaultValues: initialValues,
  });

  const role = watch("role");
  const isActive = watch("isActive");

  const onSubmit = async (values) => {
    setFormError("");
    let result;
    try {
      result = await updateUser({ id: userId, values });
    } catch {
      setFormError("Could not reach the server. Try again.");
      return;
    }

    if (result?.error) {
      setFormError(result.error);
      return;
    }

    toast.success("User updated.");
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      {formError ? <FormAlert>{formError}</FormAlert> : null}

      <section className="surface p-6">
        <h2 className="text-sm font-semibold text-ink">Profile</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="name" error={errors.name?.message}>
            <input id="name" className="input" {...register("name")} />
          </Field>
          <Field
            label="Username"
            htmlFor="username"
            error={errors.username?.message}
          >
            <input id="username" className="input" {...register("username")} />
          </Field>
          <Field label="Email" htmlFor="email" error={errors.email?.message}>
            <input id="email" type="email" className="input" {...register("email")} />
          </Field>
          <Field
            label="Avatar URL"
            htmlFor="image"
            error={errors.image?.message}
          >
            <input
              id="image"
              className="input"
              placeholder="https://…"
              {...register("image")}
            />
          </Field>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-ink-subtle">
          Passwords are never shown or editable here. Users reset their own
          password through the forgot-password flow.
        </p>
      </section>

      <section className="surface p-6">
        <h2 className="text-sm font-semibold text-ink">
          Access &amp; status
        </h2>
        {!canManageAdmins ? (
          <p className="mt-2 text-xs leading-relaxed text-ink-subtle">
            Role and admin role changes require the “Manage admin accounts”
            permission.
          </p>
        ) : null}
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Role" htmlFor="role" error={errors.role?.message}>
            <select
              id="role"
              className="input"
              disabled={isSelf}
              {...register("role")}
            >
              <option value="USER">User</option>
              <option value="ADMIN">Admin</option>
            </select>
          </Field>
          <Field
            label="Admin role"
            htmlFor="adminRoleId"
            error={errors.adminRoleId?.message}
            hint={
              role === "ADMIN"
                ? "Leave as Super admin for unrestricted access."
                : "Only applies to admin users."
            }
          >
            <select
              id="adminRoleId"
              className="input"
              disabled={role !== "ADMIN" || isSelf}
              {...register("adminRoleId")}
            >
              <option value="">Super admin (all permissions)</option>
              {adminRoles.map((adminRole) => (
                <option key={adminRole.id} value={adminRole.id}>
                  {adminRole.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <ToggleField
              label="Account active"
              hint={
                isSelf
                  ? "You cannot deactivate your own account."
                  : "Disabled accounts are signed out and cannot sign in."
              }
              htmlFor="isActive"
            >
              <input
                id="isActive"
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-gold-500"
                disabled={isSelf}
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
          Save changes
        </button>
        <Link href="/admin/users" className="btn btn-ghost">
          Cancel
        </Link>
      </div>
    </form>
  );
}
