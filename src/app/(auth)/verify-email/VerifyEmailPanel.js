"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  CheckCircle2,
  CircleAlert,
  Loader2,
  MailQuestion,
  Send,
} from "lucide-react";
import { AuthNotice } from "../_components/FormBits";

export default function VerifyEmailPanel() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const initialEmail = searchParams.get("email") ?? "";

  const [status, setStatus] = useState(token ? "verifying" : "idle");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) {
      return;
    }
    started.current = true;

    (async () => {
      try {
        const response = await fetch("/api/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        const payload = await response.json().catch(() => null);

        if (response.ok) {
          setStatus("success");
          setMessage(
            payload?.data?.message ?? "Email verified. You can sign in now.",
          );
        } else {
          setStatus("error");
          setMessage(
            payload?.error?.message ??
              "This verification link is invalid or has expired.",
          );
        }
      } catch {
        setStatus("error");
        setMessage("Could not reach the server. Try again in a moment.");
      }
    })();
  }, [token]);

  const onResend = async (event) => {
    event.preventDefault();
    const value = email.trim();

    if (!value) {
      toast.error("Enter the email address on your account.");
      return;
    }

    setResending(true);

    try {
      const response = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: value }),
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        toast.error(
          payload?.error?.message ?? "Could not resend the verification link.",
        );
        return;
      }

      setResent(true);
      toast.success("Check your inbox for the new link.");
    } catch {
      toast.error("Could not reach the server. Try again.");
    } finally {
      setResending(false);
    }
  };

  if (status === "verifying") {
    return (
      <div className="flex flex-col items-center gap-4 rounded-xl border border-white/5 bg-white/[0.02] px-6 py-10 text-center">
        <Loader2 className="h-7 w-7 animate-spin text-gold-300" aria-hidden="true" />
        <div>
          <p className="text-sm font-medium text-ink">Verifying your email…</p>
          <p className="mt-1 text-xs text-ink-subtle">
            This only takes a moment.
          </p>
        </div>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="space-y-5">
        <AuthNotice tone="success" icon={CheckCircle2} title="Email verified">
          {message}
        </AuthNotice>
        <Link href="/login" className="btn btn-gold w-full">
          Sign in to AIME
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {status === "error" ? (
        <AuthNotice tone="error" icon={CircleAlert} title="Verification failed">
          {message}
        </AuthNotice>
      ) : (
        <AuthNotice tone="info" icon={MailQuestion} title="Check your inbox">
          Open the verification link we emailed you. If it is missing or
          expired, request a new one below.
        </AuthNotice>
      )}

      {resent ? (
        <AuthNotice tone="success" icon={Send} title="New link requested">
          If that account needs verification, a fresh link is on its way.
        </AuthNotice>
      ) : (
        <form onSubmit={onResend} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="resend-email"
              className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted"
            >
              Resend verification link
            </label>
            <input
              id="resend-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="input mt-2"
            />
          </div>
          <button
            type="submit"
            className="btn btn-outline w-full"
            disabled={resending}
          >
            {resending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Sending…
              </>
            ) : (
              <>
                <Send className="h-4 w-4" aria-hidden="true" />
                Resend link
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
