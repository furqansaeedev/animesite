"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { toast } from "sonner";
import {
  Bookmark,
  History,
  Loader2,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import NavLinks from "./NavLinks";

export default function MobileNav({ links, user = null }) {
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const router = useRouter();

  const close = () => setOpen(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut({ redirect: false });
      setOpen(false);
      toast.success("Signed out.");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Could not sign out. Try again.");
    } finally {
      setSigningOut(false);
    }
  };

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        className="icon-btn"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="aime-mobile-nav"
        onClick={() => setOpen((current) => !current)}
      >
        {open ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Menu className="h-5 w-5" aria-hidden="true" />
        )}
      </button>

      {open ? (
        <>
          <button
            type="button"
            className="fixed inset-0 top-18 z-40 bg-night-950/75 backdrop-blur-sm"
            aria-label="Close menu"
            onClick={close}
          />
          <div
            id="aime-mobile-nav"
            className="fixed inset-x-0 top-18 z-40 max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-b border-white/10 bg-night-950 px-4 pb-8 pt-2 shadow-card backdrop-blur-xl animate-fade-in"
          >
            <NavLinks
              links={links}
              variant="mobile"
              onNavigate={() => setOpen(false)}
            />

            {user ? (
              <div className="mt-6">
                <p className="truncate px-0.5 text-[0.62rem] font-semibold uppercase tracking-[0.28em] text-ink-subtle">
                  {user.username || user.name || user.email}
                </p>
                <div className="mt-2">
                  {user.role === "ADMIN" ? (
                    <Link
                      href="/admin"
                      onClick={close}
                      className="menu-item text-gold-300 hover:text-gold-200"
                    >
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      Admin panel
                    </Link>
                  ) : null}
                  <Link href="/watchlist" onClick={close} className="menu-item">
                    <Bookmark className="h-4 w-4" aria-hidden="true" />
                    My Watchlist
                  </Link>
                  <Link href="/history" onClick={close} className="menu-item">
                    <History className="h-4 w-4" aria-hidden="true" />
                    Watch History
                  </Link>
                  <Link href="/profile" onClick={close} className="menu-item">
                    <User className="h-4 w-4" aria-hidden="true" />
                    My Profile
                  </Link>
                  <Link href="/settings" onClick={close} className="menu-item">
                    <Settings className="h-4 w-4" aria-hidden="true" />
                    Settings
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={signingOut}
                    className="menu-item text-red-300 hover:text-red-200 disabled:opacity-60"
                  >
                    {signingOut ? (
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                    )}
                    {signingOut ? "Signing out…" : "Log out"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-2 gap-3">
                <Link href="/login" onClick={close} className="btn btn-outline">
                  Sign in
                </Link>
                <Link href="/register" onClick={close} className="btn btn-gold">
                  Create account
                </Link>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
