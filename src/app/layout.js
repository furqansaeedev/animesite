import { Cinzel, Manrope } from "next/font/google";
import { Toaster } from "sonner";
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
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -right-28 -top-32 h-64 w-64 sm:h-80 sm:w-80">
            <div className="absolute -inset-14 rounded-full bg-gold-500/10 blur-3xl" />
            <div className="site-moon absolute inset-0 rounded-full opacity-70" />
          </div>
        </div>
        {children}
        <Toaster theme="dark" position="bottom-right" closeButton />
      </body>
    </html>
  );
}
