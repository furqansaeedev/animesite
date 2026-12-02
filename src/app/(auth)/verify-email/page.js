import { Suspense } from "react";
import Link from "next/link";
import AuthCard from "../_components/AuthCard";
import VerifyEmailPanel from "./VerifyEmailPanel";

export const metadata = {
  title: "Verify email",
  description: "Confirm the email address on your AIME account.",
};

export default function VerifyEmailPage() {
  return (
    <AuthCard
      title="Verify your email"
      description="Email verification keeps your account and watch history secure."
      footer={
        <>
          Already verified?{" "}
          <Link
            href="/login"
            className="font-semibold text-gold-300 transition hover:text-gold-200"
          >
            Sign in
          </Link>
        </>
      }
    >
      <Suspense
        fallback={
          <div className="h-48 animate-pulse rounded-xl bg-white/[0.03]" aria-hidden="true" />
        }
      >
        <VerifyEmailPanel />
      </Suspense>
    </AuthCard>
  );
}
