const JS_DAY_INDEX = {
  SUNDAY: 0,
  MONDAY: 1,
  TUESDAY: 2,
  WEDNESDAY: 3,
  THURSDAY: 4,
  FRIDAY: 5,
  SATURDAY: 6,
};

function zonedParts(instant, timeZone) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = {};
  for (const part of formatter.formatToParts(instant)) {
    if (part.type !== "literal") parts[part.type] = Number(part.value);
  }
  return parts;
}

function zonedOffsetMs(instant, timeZone) {
  const parts = zonedParts(instant, timeZone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return asUtc - instant.getTime();
}

/**
 * Next airing instant for a weekly release slot, resolved in its own timezone.
 * Returns null when the stored slot cannot be parsed.
 */
export function getNextReleaseDate(
  { dayOfWeek, releaseTime, timezone },
  now = new Date(),
) {
  const targetDay = JS_DAY_INDEX[dayOfWeek];
  if (targetDay === undefined) return null;

  const clock = /^(\d{1,2}):(\d{2})$/.exec(String(releaseTime ?? "").trim());
  if (!clock) return null;

  const hours = Number(clock[1]);
  const minutes = Number(clock[2]);
  if (hours > 23 || minutes > 59) return null;

  let timeZone = timezone;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format(now);
  } catch {
    timeZone = "UTC";
  }

  const current = zonedParts(now, timeZone);
  const currentDay = new Date(
    Date.UTC(current.year, current.month - 1, current.day),
  ).getUTCDay();
  const daysAhead = (targetDay - currentDay + 7) % 7;

  const wallMs = Date.UTC(
    current.year,
    current.month - 1,
    current.day + daysAhead,
    hours,
    minutes,
  );

  // Two passes converge on the right UTC instant across DST changes.
  let candidate = wallMs - zonedOffsetMs(new Date(wallMs), timeZone);
  candidate = wallMs - zonedOffsetMs(new Date(candidate), timeZone);

  if (candidate <= now.getTime()) {
    const nextWeek = wallMs + 7 * 24 * 60 * 60 * 1000;
    candidate = nextWeek - zonedOffsetMs(new Date(nextWeek), timeZone);
    candidate = nextWeek - zonedOffsetMs(new Date(candidate), timeZone);
  }

  return new Date(candidate);
}

export function formatCountdown(ms) {
  const totalMinutes = Math.max(0, Math.ceil(ms / 60_000));
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
