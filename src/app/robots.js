const baseUrl = (process.env.APP_URL || "http://localhost:3000").replace(
  /\/+$/,
  "",
);

export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/api",
        "/watch",
        "/watchlist",
        "/history",
        "/settings",
        "/profile",
        "/notifications",
        "/login",
        "/register",
        "/reset-password",
        "/verify-email",
        "/uploads",
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
