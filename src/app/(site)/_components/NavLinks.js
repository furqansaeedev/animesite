"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

function NavLinkList({ links, variant = "desktop", onNavigate, pathname, searchParams }) {
  const matchesHref = (href) => {
    if (!pathname) return false;

    const [path, query] = href.split("?");
    const pathMatch =
      path === "/"
        ? pathname === "/"
        : pathname === path || pathname.startsWith(`${path}/`);

    if (!pathMatch) return false;
    if (!query) return true;

    const target = new URLSearchParams(query);
    for (const [key, value] of target) {
      if (searchParams?.get(key) !== value) return false;
    }
    return true;
  };

  // A bare path yields to a more specific query sibling so only one nav
  // item lights up at a time.
  const isActive = (href) => {
    if (!matchesHref(href)) return false;
    if (href.includes("?")) return true;

    return !links.some(
      (other) =>
        other.href !== href &&
        other.href.startsWith(`${href}?`) &&
        matchesHref(other.href),
    );
  };

  if (variant === "mobile") {
    return (
      <nav aria-label="Mobile primary" className="flex flex-col">
        {links.map((link) => {
          const active = isActive(link.href);

          return (
            <Link
              key={link.href}
              href={link.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex items-center justify-between border-b border-white/5 py-3.5 text-sm font-medium transition ${
                active ? "text-gold-300" : "text-ink-muted hover:text-ink"
              }`}
            >
              {link.label}
              <span
                className={`h-1.5 w-1.5 rounded-full ${active ? "bg-gold-400" : "bg-white/10"}`}
              />
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Primary" className="hidden items-center gap-4 lg:flex xl:gap-6">
      {links.map((link) => {
        const active = isActive(link.href);

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`nav-link group ${active ? "text-gold-200" : ""}`}
          >
            {link.label}
            <span
              className={`absolute -bottom-1.5 left-0 h-px w-full origin-left bg-gradient-to-r from-gold-400 to-gold-600 transition-transform duration-300 ${
                active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
              }`}
            />
          </Link>
        );
      })}
    </nav>
  );
}

function ActiveNavLinks(props) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return (
    <NavLinkList {...props} pathname={pathname} searchParams={searchParams} />
  );
}

export default function NavLinks(props) {
  return (
    <Suspense fallback={<NavLinkList {...props} pathname={null} />}>
      <ActiveNavLinks {...props} />
    </Suspense>
  );
}
