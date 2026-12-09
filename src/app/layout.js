import { Cinzel, Manrope } from "next/font/google";
import { Toaster } from "sonner";
import SiteMoon from "./_components/SiteMoon";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const cinzel = Cinzel({
  subsets: ["latin"],
  variable: "--font-cinzel",
  display: "swap",
});

const appUrl = process.env.APP_URL || "http://localhost:3000";

const siteDescription =
  "AIME is a premium home for anime discovery, seasonal releases, watchlists, watch history and a curated release schedule.";

export const metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "AIME — Anime, curated cinematically",
    template: "%s · AIME",
  },
  description: siteDescription,
  applicationName: "AIME",
  keywords: ["anime", "AIME", "anime catalog", "anime schedule", "watchlist"],
  openGraph: {
    type: "website",
    siteName: "AIME",
    title: "AIME — Anime, curated cinematically",
    description: siteDescription,
    url: appUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "AIME — Anime, curated cinematically",
    description: siteDescription,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport = {
  themeColor: "#050a14",
  colorScheme: "dark",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${manrope.variable} ${cinzel.variable}`}
    >
      <body>
        <div
          aria-hidden="true"
          className="global-moon pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <SiteMoon
            priority
            sizes="(min-width: 1024px) 128px, (min-width: 640px) 96px, 80px"
            className="absolute right-8 top-20 h-20 w-20 sm:right-12 sm:top-24 sm:h-24 sm:w-24 lg:h-32 lg:w-32"
          />
        </div>
        {children}
        <Toaster theme="dark" position="bottom-right" closeButton />
      </body>
    </html>
  );
}
