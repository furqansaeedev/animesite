import { format, formatDistanceToNowStrict, isToday, isTomorrow } from "date-fns";

function toDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value, pattern = "MMM d, yyyy") {
  const date = toDate(value);
  return date ? format(date, pattern) : null;
}

export function formatDateTime(value) {
  const date = toDate(value);
  return date ? format(date, "MMM d, yyyy · HH:mm") : null;
}

// Air dates are stored as UTC; these formatters pin the display to UTC so the
// calendar date and time an admin entered never shift with the server zone.
const utcWeekdayDate = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const utcClockTime = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "UTC",
});
const utcCalendarDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function formatTime(value) {
  const date = toDate(value);
  return date ? utcClockTime.format(date) : null;
}

export function formatUtcDate(value) {
  const date = toDate(value);
  return date ? utcCalendarDate.format(date) : null;
}

export function formatRelativeDate(value) {
  const date = toDate(value);
  if (!date) return null;
  if (isToday(date)) return `Today, ${format(date, "HH:mm")}`;
  if (isTomorrow(date)) return `Tomorrow, ${format(date, "HH:mm")}`;
  return `${formatDistanceToNowStrict(date, { addSuffix: true })} · ${format(date, "MMM d, HH:mm")}`;
}

export function formatWeekdayDate(value) {
  const date = toDate(value);
  return date ? utcWeekdayDate.format(date) : null;
}

export function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return null;

  const totalMinutes = Math.round(seconds / 60);
  if (totalMinutes < 1) return "<1 min";
  if (totalMinutes < 60) return `${totalMinutes} min`;

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
}

export function formatEpisodeCount(count) {
  if (!Number.isFinite(count) || count <= 0) return null;
  return count === 1 ? "1 episode" : `${count} episodes`;
}

export function formatRating(rating) {
  if (typeof rating !== "number") return null;
  return rating.toFixed(1);
}
