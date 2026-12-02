import Link from "next/link";
import AuthCard from "../_components/AuthCard";
import RegisterForm from "./RegisterForm";

export const metadata = {
  title: "Create account",
  description: "Create your AIME account to build a watchlist and track episodes.",
};

export default function RegisterPage() {
  return (
    <AuthCard
      title="Join AIME"
      description="Create an account to build your watchlist, follow release schedules and receive episode alerts."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-gold-300 transition hover:text-gold-200"
          >
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthCard>
  );
}
