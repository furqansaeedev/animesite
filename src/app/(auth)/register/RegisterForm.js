"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, MailCheck, UserPlus } from "lucide-react";
import { registerSchema } from "@/lib/validation/auth";
import PasswordField from "../_components/PasswordField";
import { AuthNotice, TextField } from "../_components/FormBits";

export default function RegisterForm() {
  const [success, setSuccess] = useState(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
  });

  const onSubmit = async (values) => {
    let response;
    try {
      response = await fetch("/api/auth/register", {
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
      const message =
        payload?.error?.message ?? "Could not create your account.";
      const code = payload?.error?.code;

      if (code === "EMAIL_TAKEN") {
        setError("email", { type: "server", message });
      } else if (code === "USERNAME_TAKEN") {
        setError("username", { type: "server", message });
      }
      toast.error(message);
      return;
    }

    setSuccess(
      payload?.data?.message ??
        "Account created. Check your inbox to verify your email.",
    );
    toast.success("Account created.");
  };

  if (success) {
    return (
      <div className="space-y-5">
        <AuthNotice tone="success" icon={MailCheck} title="Check your inbox">
          {success}
        </AuthNotice>
        <p className="text-sm leading-relaxed text-ink-muted">
          Your account is not active until the email address is verified. The
          link expires in 24 hours.
        </p>
        <Link href="/login" className="btn btn-gold w-full">
          Continue to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <TextField
        id="username"
        label="Username"
        autoComplete="username"
        placeholder="your_handle"
        error={errors.username?.message}
        registration={register("username")}
        hint={<span className="text-[0.68rem] text-ink-subtle">3–24 characters</span>}
      />

      <TextField
        id="email"
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="you@example.com"
        error={errors.email?.message}
        registration={register("email")}
      />

      <PasswordField
        id="password"
        label="Password"
        autoComplete="new-password"
        placeholder="Create a password"
        error={errors.password?.message}
        registration={register("password")}
        hint={<span className="text-[0.68rem] text-ink-subtle">8+ chars, letter + number</span>}
      />

      <PasswordField
        id="confirmPassword"
        label="Confirm password"
        autoComplete="new-password"
        placeholder="Repeat your password"
        error={errors.confirmPassword?.message}
        registration={register("confirmPassword")}
      />

      <div>
        <label
          htmlFor="acceptTerms"
          className="flex items-start gap-3 text-xs leading-relaxed text-ink-muted"
        >
          <input
            id="acceptTerms"
            type="checkbox"
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/20 bg-night-900 accent-gold-500"
            aria-invalid={errors.acceptTerms ? true : undefined}
            aria-describedby={
              errors.acceptTerms ? "acceptTerms-error" : undefined
            }
            {...register("acceptTerms")}
          />
          <span>
            I agree to follow AIME&apos;s community guidelines and understand
            that reviews are moderated before publishing.
          </span>
        </label>
        {errors.acceptTerms ? (
          <p
            id="acceptTerms-error"
            role="alert"
            className="mt-1.5 text-xs text-red-300"
          >
            {errors.acceptTerms.message}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        className="btn btn-gold w-full"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Creating account…
          </>
        ) : (
          <>
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Create account
          </>
        )}
      </button>
    </form>
  );
}
