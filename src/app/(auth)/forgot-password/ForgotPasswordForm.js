"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, MailCheck, Send } from "lucide-react";
import { forgotPasswordSchema } from "@/lib/validation/auth";
import { AuthNotice, TextField } from "../_components/FormBits";

export default function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values) => {
    let response;
    try {
      response = await fetch("/api/auth/forgot-password", {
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
        payload?.error?.message ?? "Could not start the reset process.",
      );
      return;
    }

    setSent(true);
    toast.success("Check your inbox for the reset link.");
  };

  if (sent) {
    return (
      <div className="space-y-5">
        <AuthNotice tone="success" icon={MailCheck} title="Check your inbox">
          If an account exists for that email, a password reset link is on its
          way. The link expires in 15 minutes.
        </AuthNotice>
        <Link href="/login" className="btn btn-outline w-full">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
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

      <button
        type="submit"
        className="btn btn-gold w-full"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Sending…
          </>
        ) : (
          <>
            <Send className="h-4 w-4" aria-hidden="true" />
            Send reset link
          </>
        )}
      </button>
    </form>
  );
}
