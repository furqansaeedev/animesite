"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import { Loader2, LogIn, MailWarning } from "lucide-react";
import { loginSchema } from "@/lib/validation/auth";
import PasswordField from "../_components/PasswordField";
import { AuthNotice, TextField } from "../_components/FormBits";

function safeCallbackUrl(value) {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\u0000-\u001f]/.test(value)
  ) {
    return "/";
  }
  return value;
}

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = safeCallbackUrl(searchParams.get("callbackUrl"));
  const [unverified, setUnverified] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "" },
  });

  const onSubmit = async (values) => {
    setUnverified(false);

    let result;
    try {
      result = await signIn("credentials", {
        identifier: values.identifier,
        password: values.password,
        redirect: false,
      });
    } catch {
      toast.error("Could not reach the server. Try again.");
      return;
    }

    if (result?.error) {
      if (result.code === "email_not_verified") {
        setUnverified(true);
        setUnverifiedEmail(
          values.identifier.includes("@") ? values.identifier.trim() : "",
        );
        toast.error("Verify your email before signing in.");
        return;
      }
      if (result.code === "rate_limited") {
        toast.error("Too many attempts. Please try again later.");
        return;
      }
      if (result.code === "account_disabled") {
        toast.error("This account has been disabled. Contact support.");
        return;
      }
      toast.error("Invalid email/username or password.");
      return;
    }

    toast.success("Welcome back.");
    router.replace(callbackUrl);
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {unverified ? (
        <AuthNotice
          tone="error"
          icon={MailWarning}
          title="Email not verified"
        >
          <p>
            Confirm your email address before signing in.{" "}
            <Link
              href={
                unverifiedEmail
                  ? `/verify-email?email=${encodeURIComponent(unverifiedEmail)}`
                  : "/verify-email"
              }
              className="font-semibold underline decoration-gold-400/50 underline-offset-2 hover:text-gold-200"
            >
              Resend verification link
            </Link>
          </p>
        </AuthNotice>
      ) : null}

      <TextField
        id="identifier"
        label="Email or username"
        autoComplete="username"
        placeholder="you@example.com"
        error={errors.identifier?.message}
        registration={register("identifier")}
      />

      <PasswordField
        id="password"
        label="Password"
        autoComplete="current-password"
        placeholder="Your password"
        error={errors.password?.message}
        registration={register("password")}
        hint={
          <Link
            href="/forgot-password"
            className="text-xs text-gold-300 transition hover:text-gold-200"
          >
            Forgot password?
          </Link>
        }
      />

      <button
        type="submit"
        className="btn btn-gold w-full"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Signing in…
          </>
        ) : (
          <>
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Sign in
          </>
        )}
      </button>

      <p className="text-center text-xs leading-relaxed text-ink-subtle">
        By continuing you agree to AIME&apos;s community guidelines and terms of
        use.
      </p>
    </form>
  );
}
