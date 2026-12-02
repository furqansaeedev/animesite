export const ANIME_TYPES = ["TV", "MOVIE", "OVA", "ONA", "SPECIAL"];

export const ANIME_TYPE_LABELS = {
  TV: "TV",
  MOVIE: "Movie",
  OVA: "OVA",
  ONA: "ONA",
  SPECIAL: "Special",
};

export const ANIME_STATUSES = ["ONGOING", "COMPLETED", "UPCOMING", "HIATUS"];

export const ANIME_STATUS_LABELS = {
  ONGOING: "Airing",
  COMPLETED: "Completed",
  UPCOMING: "Upcoming",
  HIATUS: "Hiatus",
};

export const ANIME_STATUS_TONES = {
  ONGOING: "border-gold-500/30 bg-gold-500/10 text-gold-200",
  COMPLETED: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
  UPCOMING: "border-sky-500/25 bg-sky-500/10 text-sky-300",
  HIATUS: "border-red-500/25 bg-red-500/10 text-red-300",
};

export const CATALOG_SORTS = ["popular", "rating", "newest", "title"];

export const CATALOG_SORT_LABELS = {
  popular: "Most popular",
  rating: "Top rated",
  newest: "Newest",
  title: "A to Z",
};

export const SEASON_QUARTER_LABELS = {
  WINTER: "Winter",
  SPRING: "Spring",
  SUMMER: "Summer",
  FALL: "Fall",
};

export const WEEKDAYS = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];

export const WEEKDAY_LABELS = {
  MONDAY: "Monday",
  TUESDAY: "Tuesday",
  WEDNESDAY: "Wednesday",
  THURSDAY: "Thursday",
  FRIDAY: "Friday",
  SATURDAY: "Saturday",
  SUNDAY: "Sunday",
};

export const ANIME_RELATION_LABELS = {
  SEQUEL: "Sequel",
  PREQUEL: "Prequel",
  SIDE_STORY: "Side story",
  SPIN_OFF: "Spin-off",
  ALTERNATIVE: "Alternative",
  RELATED: "Related",
};

export const MEDIA_QUALITY_LABELS = {
  Q240: "240p",
  Q360: "360p",
  Q720: "720p",
  Q1080: "1080p",
  UNKNOWN: null,
};

const JS_DAY_TO_WEEKDAY = [
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
];

export function getWeekdayFromDate(date = new Date()) {
  return JS_DAY_TO_WEEKDAY[date.getDay()];
}

export function getSeasonLabel(season) {
  if (!season) return null;
  const quarter = SEASON_QUARTER_LABELS[season.quarter] ?? season.quarter;
  return `${quarter} ${season.year}`;
}

export function getSeasonLabelFromDate(date = new Date()) {
  const month = date.getMonth();
  const quarter =
    month < 3 ? "WINTER" : month < 6 ? "SPRING" : month < 9 ? "SUMMER" : "FALL";

  return getSeasonLabel({ quarter, year: date.getFullYear() });
}
