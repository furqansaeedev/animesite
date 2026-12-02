import { Suspense } from "react";
import Link from "next/link";
import AuthCard from "../_components/AuthCard";
import LoginForm from "./LoginForm";

export const metadata = {
  title: "Sign in",
  description: "Sign in to AIME to sync your watchlist, history and notifications.",
};

export default function LoginPage() {
  return (
    <AuthCard
      title="Welcome back"
      description="Sign in to sync your watchlist, watch history and episode notifications."
      footer={
        <>
          New to AIME?{" "}
          <Link
            href="/register"
            className="font-semibold text-gold-300 transition hover:text-gold-200"
          >
            Create an account
          </Link>
        </>
      }
    >
      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-xl bg-white/[0.03]" aria-hidden="true" />
        }
      >
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
