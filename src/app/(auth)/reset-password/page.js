import { Suspense } from "react";
import AuthCard from "../_components/AuthCard";
import ResetPasswordForm from "./ResetPasswordForm";

export const metadata = {
  title: "Reset password",
  description: "Choose a new password for your AIME account.",
};

export default function ResetPasswordPage() {
  return (
    <AuthCard
      title="Choose a new password"
      description="Your reset link can be used once and expires 15 minutes after it was requested."
    >
      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-xl bg-white/[0.03]" aria-hidden="true" />
        }
      >
        <ResetPasswordForm />
      </Suspense>
    </AuthCard>
  );
}
