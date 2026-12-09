"use client";

import { useId, useRef, useState } from "react";
import { CalendarDays, Radio } from "lucide-react";
import EmptyState from "../catalog/EmptyState";
import ScheduleCard from "./ScheduleCard";
import RequestAnime from "./RequestAnime";

const TABS = [
  { id: "ongoing", label: "Ongoing anime", icon: Radio },
  { id: "upcoming", label: "Upcoming", icon: CalendarDays },
];

export default function ScheduleBoard({ ongoing, upcoming }) {
  const [tab, setTab] = useState("ongoing");
  const baseId = useId();
  const tabRefs = useRef({});

  const items = tab === "ongoing" ? ongoing : upcoming;

  const onTabKeyDown = (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = tab === "ongoing" ? "upcoming" : "ongoing";
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className="mt-8">
      <div
        role="tablist"
        aria-label="Schedule view"
        onKeyDown={onTabKeyDown}
        className="inline-flex rounded-full border border-white/10 bg-night-950/70 p-1"
      >
        {TABS.map(({ id, label, icon: Icon }) => {
          const selected = tab === id;
          const count = id === "ongoing" ? ongoing.length : upcoming.length;

          return (
            <button
              key={id}
              ref={(node) => {
                tabRefs.current[id] = node;
              }}
              type="button"
              role="tab"
              id={`${baseId}-${id}-tab`}
              aria-selected={selected}
              aria-controls={`${baseId}-${id}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.16em] transition ${
                selected
                  ? "bg-gold-500/15 text-gold-200"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[0.6rem] font-semibold ${
                  selected
                    ? "bg-gold-500/20 text-gold-200"
                    : "bg-white/5 text-ink-subtle"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`${baseId}-${tab}-panel`}
        aria-labelledby={`${baseId}-${tab}-tab`}
        className="mt-6 animate-fade-in"
      >
        {items.length ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
            {items.map((item) => (
              <ScheduleCard key={item.id} item={item} />
            ))}
          </div>
        ) : tab === "ongoing" ? (
          <EmptyState
            icon={Radio}
            title="Nothing airing right now"
            description="Titles marked as ongoing appear here with their weekly release slot as soon as they are published."
          />
        ) : (
          <EmptyState
            icon={CalendarDays}
            title="No upcoming titles yet"
            description="Announced anime appear here with their season and release window once they are added to the catalog."
          />
        )}
      </div>

      <RequestAnime />
    </div>
  );
}
