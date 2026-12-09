"use client";

import { useId, useRef, useState, useSyncExternalStore } from "react";
import { CalendarDays, Radio } from "lucide-react";
import EmptyState from "../catalog/EmptyState";
import ScheduleCard from "./ScheduleCard";
import RequestAnime from "./RequestAnime";
import { WEEKDAY_LABELS, getWeekdayFromDate } from "@/lib/anime-meta";

const TABS = [
  { id: "ongoing", label: "Ongoing anime", icon: Radio },
  { id: "upcoming", label: "Upcoming", icon: CalendarDays },
];

const DAY_FILTERS = [
  { id: "TODAY", label: "Today" },
  { id: "MONDAY", label: "Mon" },
  { id: "TUESDAY", label: "Tue" },
  { id: "WEDNESDAY", label: "Wed" },
  { id: "THURSDAY", label: "Thu" },
  { id: "FRIDAY", label: "Fri" },
  { id: "SATURDAY", label: "Sat" },
  { id: "SUNDAY", label: "Sun" },
];

function subscribeToDayChange(onChange) {
  const now = new Date();
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const timer = setTimeout(
    onChange,
    nextMidnight.getTime() - now.getTime() + 1_000,
  );
  return () => clearTimeout(timer);
}

function getTodayName() {
  return getWeekdayFromDate();
}

function getServerTodayName() {
  return null;
}

export default function ScheduleBoard({ ongoing, upcoming }) {
  const [tab, setTab] = useState("ongoing");
  const [day, setDay] = useState("TODAY");
  const baseId = useId();
  const tabRefs = useRef({});

  const todayName = useSyncExternalStore(
    subscribeToDayChange,
    getTodayName,
    getServerTodayName,
  );
  const activeDay = day === "TODAY" ? todayName : day;
  const filteredOngoing =
    activeDay === null
      ? ongoing
      : ongoing.filter(
          (item) => !item.schedule || item.schedule.dayOfWeek === activeDay,
        );

  const items = tab === "ongoing" ? filteredOngoing : upcoming;
  const selectedDayLabel =
    DAY_FILTERS.find((filter) => filter.id === day)?.label ?? "this day";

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

      {tab === "ongoing" ? (
        <div
          role="group"
          aria-label="Filter ongoing releases by day"
          className="mt-4 flex flex-wrap items-center gap-1.5"
        >
          {DAY_FILTERS.map((filter) => {
            const selected = day === filter.id;

            return (
              <button
                key={filter.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setDay(filter.id)}
                className={`rounded-full border px-3 py-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.16em] transition ${
                  selected
                    ? "border-gold-500/40 bg-gold-500/15 text-gold-200"
                    : "border-white/10 bg-night-950/60 text-ink-muted hover:border-gold-500/30 hover:text-gold-200"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
      ) : null}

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
        ) : tab === "upcoming" ? (
          <EmptyState
            icon={CalendarDays}
            title="No upcoming titles yet"
            description="Announced anime appear here with their season and release window once they are added to the catalog."
          />
        ) : ongoing.length ? (
          <EmptyState
            icon={CalendarDays}
            title={`Nothing airing on ${selectedDayLabel}`}
            description={`No ongoing titles have a ${
              WEEKDAY_LABELS[activeDay] ?? selectedDayLabel
            } release slot yet.`}
          />
        ) : (
          <EmptyState
            icon={Radio}
            title="Nothing airing right now"
            description="Titles marked as ongoing appear here with their weekly release slot as soon as they are published."
          />
        )}
      </div>

      <RequestAnime />
    </div>
  );
}
