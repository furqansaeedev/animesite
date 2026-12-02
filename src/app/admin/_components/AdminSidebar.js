"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Bell,
  CalendarClock,
  CalendarDays,
  Clapperboard,
  Image as ImageIcon,
  LayoutDashboard,
  ListVideo,
  MessageSquare,
  Settings,
  ShieldCheck,
  Tags,
  Users,
  X,
} from "lucide-react";

const SECTIONS = [
  {
    title: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
      {
        href: "/admin/analytics",
        label: "Analytics",
        icon: BarChart3,
        permission: "analytics.view",
      },
    ],
  },
  {
    title: "Content",
    items: [
      {
        href: "/admin/anime",
        label: "Anime",
        icon: Clapperboard,
        permission: "anime.manage",
      },
      {
        href: "/admin/episodes",
        label: "Episodes",
        icon: ListVideo,
        permission: "episodes.manage",
      },
      {
        href: "/admin/genres",
        label: "Genres",
        icon: Tags,
        permission: "genres.manage",
      },
      {
        href: "/admin/media",
        label: "Media URLs",
        icon: ImageIcon,
        permission: "media.manage",
      },
      {
        href: "/admin/seasons",
        label: "Seasons",
        icon: CalendarDays,
        permission: "seasons.manage",
      },
      {
        href: "/admin/schedule",
        label: "Release schedule",
        icon: CalendarClock,
        permission: "schedule.manage",
      },
    ],
  },
  {
    title: "Community",
    items: [
      {
        href: "/admin/users",
        label: "Users",
        icon: Users,
        permission: "users.manage",
      },
      {
        href: "/admin/reviews",
        label: "Reviews",
        icon: MessageSquare,
        permission: "reviews.moderate",
      },
      {
        href: "/admin/notifications",
        label: "Notifications",
        icon: Bell,
        permission: "notifications.manage",
      },
    ],
  },
  {
    title: "System",
    items: [
      {
        href: "/admin/settings/admins",
        label: "Admin settings",
        icon: ShieldCheck,
        permission: "admins.manage",
      },
      {
        href: "/admin/settings/website",
        label: "Website settings",
        icon: Settings,
        permission: "settings.website",
      },
    ],
  },
];

export default function AdminSidebar({ open, onClose, permissions = [] }) {
  const pathname = usePathname();
  const allowed = new Set(permissions);

  const visibleSections = SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter(
      (item) => !item.permission || allowed.has(item.permission),
    ),
  })).filter((section) => section.items.length > 0);

  const isActive = (item) =>
    item.exact
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <>
      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-night-950/70 backdrop-blur-sm lg:hidden"
          aria-label="Close admin menu"
          onClick={onClose}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-white/5 bg-night-900/95 backdrop-blur-xl transition-transform duration-300 ease-cinematic lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Admin navigation"
      >
        <div className="flex h-18 items-center justify-between border-b border-white/5 px-5">
          <Link
            href="/admin"
            className="inline-flex items-center gap-2.5"
            aria-label="AIME admin home"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-gold-500/40 bg-gradient-to-br from-gold-500/20 to-transparent">
              <span className="h-2.5 w-2.5 rotate-45 rounded-[2px] bg-gradient-to-br from-gold-200 to-gold-500" />
            </span>
            <span>
              <span className="gold-text block font-display text-lg font-semibold tracking-[0.28em]">
                AIME
              </span>
              <span className="block text-[0.55rem] font-semibold uppercase tracking-[0.32em] text-ink-subtle">
                Admin
              </span>
            </span>
          </Link>
          <button
            type="button"
            className="icon-btn lg:hidden"
            onClick={onClose}
            aria-label="Close admin menu"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav className="no-scrollbar flex-1 overflow-y-auto px-3 py-5">
          {visibleSections.map((section) => (
            <div key={section.title} className="mb-6">
              <p className="px-3 pb-2 text-[0.58rem] font-semibold uppercase tracking-[0.3em] text-ink-subtle/80">
                {section.title}
              </p>
              <ul className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item);

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onClose}
                        aria-current={active ? "page" : undefined}
                        className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition duration-200 ${
                          active
                            ? "bg-gold-500/10 text-gold-200"
                            : "text-ink-muted hover:bg-white/5 hover:text-ink"
                        }`}
                      >
                        <Icon
                          className={`h-4.5 w-4.5 ${
                            active
                              ? "text-gold-300"
                              : "text-ink-subtle group-hover:text-ink-muted"
                          }`}
                          aria-hidden="true"
                        />
                        <span className="flex-1">{item.label}</span>
                        {active ? (
                          <span className="h-1.5 w-1.5 rounded-full bg-gold-400" />
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/5 p-3">
          <Link href="/" className="menu-item">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to site
          </Link>
        </div>
      </aside>
    </>
  );
}
