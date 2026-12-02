import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import BrandMark from "./BrandMark";
import MobileNav from "./MobileNav";
import NavLinks from "./NavLinks";
import NavSearch from "./NavSearch";
import PublicNavActions from "./PublicNavActions";
import { SITE_NAV_LINKS } from "@/lib/site-nav";

export default function PublicNavbar({ user = null, unreadCount = 0 }) {
  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-night-950/80 backdrop-blur-xl">
      <div className="shell flex h-18 items-center justify-between gap-4">
        <div className="flex items-center gap-8 xl:gap-10">
          <BrandMark />
          <NavLinks links={SITE_NAV_LINKS} />
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5">
          {user?.role === "ADMIN" ? (
            <Link
              href="/admin"
              className="hidden items-center gap-1.5 rounded-full border border-gold-500/30 bg-gold-500/10 px-3 py-1.5 text-xs font-semibold text-gold-300 transition hover:border-gold-500/50 hover:text-gold-200 sm:inline-flex"
              aria-label="Open admin panel"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Admin
            </Link>
          ) : null}
          <NavSearch />
          <PublicNavActions user={user} unreadCount={unreadCount} />
          <MobileNav links={SITE_NAV_LINKS} user={user} />
        </div>
      </div>
    </header>
  );
}
