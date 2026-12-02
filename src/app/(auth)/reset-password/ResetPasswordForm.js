"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CircleAlert, KeyRound, Loader2 } from "lucide-react";
import { resetPasswordSchema } from "@/lib/validation/auth";
import PasswordField from "../_components/PasswordField";
import { AuthNotice } from "../_components/FormBits";

export default function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [done, setDone] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token, password: "", confirmPassword: "" },
  });

  if (!token) {
    return (
      <div className="space-y-5">
        <AuthNotice tone="error" icon={CircleAlert} title="Missing reset token">
          This page needs a valid reset link. Request a new one from the forgot
          password page.
        </AuthNotice>
        <Link href="/forgot-password" className="btn btn-gold w-full">
          Request a new link
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="space-y-5">
        <AuthNotice tone="success" icon={KeyRound} title="Password updated">
          Your password has been changed. Sign in with your new password.
        </AuthNotice>
        <Link href="/login" className="btn btn-gold w-full">
          Go to sign in
        </Link>
      </div>
    );
  }

  const onSubmit = async (values) => {
    let response;
    try {
      response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
    } catch {
      toast.error("Could not reach the server. Try again.");
      return;
    }

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      toast.error(
        payload?.error?.message ?? "Could not reset your password.",
      );
      return;
    }

    setDone(true);
    toast.success("Password updated.");
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <input type="hidden" {...register("token")} />

      <PasswordField
        id="password"
        label="New password"
        autoComplete="new-password"
        placeholder="New password"
        error={errors.password?.message}
        registration={register("password")}
        hint={<span className="text-[0.68rem] text-ink-subtle">8+ chars, letter + number</span>}
      />

      <PasswordField
        id="confirmPassword"
        label="Confirm new password"
        autoComplete="new-password"
        placeholder="Repeat new password"
        error={errors.confirmPassword?.message}
        registration={register("confirmPassword")}
      />

      <button
        type="submit"
        className="btn btn-gold w-full"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Updating password…
          </>
        ) : (
          <>
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            Update password
          </>
        )}
      </button>
    </form>
  );
}
