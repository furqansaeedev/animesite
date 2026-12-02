import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import authConfig from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);

function loginRedirect(nextUrl) {
  const loginUrl = new URL("/login", nextUrl);
  loginUrl.searchParams.set(
    "callbackUrl",
    `${nextUrl.pathname}${nextUrl.search}`,
  );
  return NextResponse.redirect(loginUrl);
}

export default auth((request) => {
  const { nextUrl } = request;
  const user = request.auth?.user;

  if (nextUrl.pathname === "/admin" || nextUrl.pathname.startsWith("/admin/")) {
    if (!user) {
      return loginRedirect(nextUrl);
    }
    // Fast path using the token's role so non-admins never receive a streamed
    // admin shell. The admin layout still re-reads the role from the database,
    // so a demoted admin is blocked even if their token still says ADMIN; a
    // promoted user picks up the new role on their next sign-in.
    if (user.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/", nextUrl), 307);
    }
    return NextResponse.next();
  }

  if (!user) {
    return loginRedirect(nextUrl);
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/admin/:path*",
    "/watchlist/:path*",
    "/history/:path*",
    "/profile/:path*",
    "/settings/:path*",
  ],
};
