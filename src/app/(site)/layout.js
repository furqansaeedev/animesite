import { Suspense } from "react";
import PublicNavbar from "./_components/PublicNavbar";
import PublicNavbarSession from "./_components/PublicNavbarSession";
import AnalyticsBeacon from "./_components/AnalyticsBeacon";
import SiteFooter from "./_components/SiteFooter";

export default function SiteLayout({ children }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-gold-500 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-night-950"
      >
        Skip to content
      </a>
      <Suspense fallback={<PublicNavbar />}>
        <PublicNavbarSession />
      </Suspense>
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <Suspense fallback={null}>
        <AnalyticsBeacon />
      </Suspense>
    </div>
  );
}
