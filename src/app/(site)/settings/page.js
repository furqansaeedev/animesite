import { Suspense } from "react";
import Link from "next/link";
import { BadgeCheck, ImageUp, ShieldAlert, UserRound } from "lucide-react";
import { PageSkeleton } from "../_components/catalog/Skeletons";
import AccountForm from "./_components/AccountForm";
import PasswordForm from "./_components/PasswordForm";
import DangerZone from "./_components/DangerZone";
import { requireUser } from "@/lib/getCurrentUser";
import { getPrisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";

export const metadata = {
  title: "Settings",
  description: "Manage your AIME account details and password.",
};

async function SettingsContent() {
  const sessionUser = await requireUser("/settings");
  const account = await getPrisma().user.findUnique({
    where: { id: sessionUser.id },
    select: {
      name: true,
      username: true,
      email: true,
      emailVerified: true,
      passwordHash: true,
      createdAt: true,
    },
  });

  if (!account) {
    return null;
  }

  const hasPassword = Boolean(account.passwordHash);

  return (
    <div className="shell py-12 lg:py-16">
      <p className="eyebrow">
        <span aria-hidden="true" className="h-px w-10 bg-gold-500/60" />
        Account
      </p>
      <h1 className="page-title mt-4">Settings</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">
        Manage how your account appears across AIME and keep your sign-in
        details secure.
      </p>

      <div className="mt-10 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <AccountForm name={account.name} username={account.username} />
          {hasPassword ? (
            <PasswordForm />
          ) : (
            <div className="surface p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
                <ShieldAlert className="h-4 w-4 text-gold-300" aria-hidden="true" />
                Password
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                This account signs in without a password, so there is nothing
                to change here.
              </p>
            </div>
          )}
          <DangerZone hasPassword={hasPassword} username={account.username} />
        </div>

        <aside className="space-y-4">
          <div className="surface p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <UserRound className="h-4 w-4 text-gold-300" aria-hidden="true" />
              Signed in as
            </h2>
            <p className="mt-3 text-sm font-semibold text-ink">
              {account.username}
            </p>
            <p className="mt-1 break-all text-sm text-ink-muted">
              {account.email}
            </p>
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
              <BadgeCheck
                className={`h-3.5 w-3.5 ${account.emailVerified ? "text-emerald-300" : "text-ink-subtle"}`}
                aria-hidden="true"
              />
              {account.emailVerified ? "Email verified" : "Email unverified"}
            </p>
            <p className="mt-3 text-xs text-ink-subtle">
              Member since {formatDate(account.createdAt)}
            </p>
          </div>

          <div className="surface p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <ImageUp className="h-4 w-4 text-gold-300" aria-hidden="true" />
              Profile photo
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Add or change the photo shown next to your reviews.
            </p>
            <Link href="/profile" className="btn btn-outline btn-sm mt-4">
              Manage on your profile
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}
