import { z } from "zod";
import { ALL_PERMISSION_KEYS } from "@/lib/admin/permissions";
import { isManagedVideoKey } from "@/lib/media-keys";

const httpUrlPattern = /^https?:\/\/\S+$/i;
const localImagePattern = /^\/(?!\/)\S+$/;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isVideoRef = (value) =>
  httpUrlPattern.test(value) || isManagedVideoKey(value);
const isImageRef = (value) =>
  httpUrlPattern.test(value) || localImagePattern.test(value);

// Videos are either a public http(s) URL or a Backblaze B2 object key; keys
// are resolved to signed URLs on the server and never stored as URLs.
const requiredVideoRef = z
  .string()
  .trim()
  .min(1, "Enter a URL or a storage object key.")
  .max(2048)
  .refine(
    isVideoRef,
    "Enter an http(s) URL or a storage key such as aime/episodes/show/episode-01/720p.mp4.",
  );

const optionalVideoRef = z
  .string()
  .trim()
  .max(2048)
  .optional()
  .nullable()
  .refine(
    (value) => !value || isVideoRef(value),
    "Enter an http(s) URL or a storage key such as aime/episodes/show/episode-01/720p.mp4.",
  )
  .transform((value) => value || null);

// Images may live in /public (e.g. /images/anime/poster.jpg) or on any
// public https host, including a future public B2 image bucket.
const requiredImageRef = z
  .string()
  .trim()
  .min(1, "Enter an image URL or path.")
  .max(2048)
  .refine(
    isImageRef,
    "Enter a full https:// URL or a site path such as /images/anime/poster.jpg.",
  );

const optionalImageRef = z
  .string()
  .trim()
  .max(2048)
  .optional()
  .nullable()
  .refine(
    (value) => !value || isImageRef(value),
    "Enter a full https:// URL or a site path such as /images/anime/poster.jpg.",
  )
  .transform((value) => value || null);

const optionalUrl = z
  .string()
  .trim()
  .max(2048)
  .optional()
  .nullable()
  .refine(
    (value) => !value || httpUrlPattern.test(value),
    "Enter a valid http:// or https:// URL.",
  )
  .transform((value) => value || null);

const optionalText = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((value) => value || null);

// Accepts the raw form value ("YYYY-MM-DD" or "") and its own parsed output
// (a Date), because the client resolver sends parsed values back to the server
// action, which validates them again.
const optionalDate = z.preprocess(
  (value) =>
    value instanceof Date
      ? Number.isNaN(value.getTime())
        ? ""
        : value.toISOString()
      : value,
  z
    .string()
    .trim()
    .max(40)
    .optional()
    .nullable()
    .refine(
      (value) => !value || !Number.isNaN(Date.parse(value)),
      "Enter a valid date.",
    )
    .transform((value) => (value ? new Date(value) : null)),
);

const optionalInt = (min, max) =>
  z.number().int().min(min).max(max).optional().nullable();

const idSchema = z.string().trim().min(1, "Missing reference.").max(64);

export const ANIME_TYPES = ["TV", "MOVIE", "OVA", "ONA", "SPECIAL"];
export const ANIME_STATUSES = ["ONGOING", "COMPLETED", "UPCOMING", "HIATUS"];
export const ANIME_SORTS = ["newest", "oldest", "title", "rating"];

export const animePayloadSchema = z.object({
  title: z.string().trim().min(2, "Title is required.").max(160),
  nativeTitle: optionalText(160),
  slug: z
    .string()
    .trim()
    .max(90)
    .optional()
    .nullable()
    .refine(
      (value) => !value || slugPattern.test(value),
      "Use lowercase letters, numbers and single hyphens.",
    )
    .transform((value) => value || null),
  synopsis: z
    .string()
    .trim()
    .min(10, "Write at least a short synopsis.")
    .max(6000),
  posterUrl: requiredImageRef,
  bannerUrl: optionalImageRef,
  thumbnailUrl: optionalImageRef,
  releaseYear: optionalInt(1900, 2100),
  type: z.enum(ANIME_TYPES),
  status: z.enum(ANIME_STATUSES),
  studio: optionalText(120),
  rating: z.number().min(0).max(10).optional().nullable(),
  totalEpisodes: optionalInt(1, 5000),
  languages: z
    .string()
    .max(240, "Keep the language list under 240 characters.")
    .optional()
    .transform((value) =>
      (value ?? "")
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean),
    )
    .refine(
      (list) =>
        list.length <= 8 && list.every((entry) => entry.length <= 40),
      "Use up to 8 languages, each 40 characters or fewer.",
    ),
  isFeatured: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  seasonId: z
    .string()
    .trim()
    .max(64)
    .optional()
    .nullable()
    .transform((value) => value || null),
  genreIds: z.array(idSchema).max(30).optional(),
  seoTitle: optionalText(70),
  seoDescription: optionalText(170),
});

export const episodePayloadSchema = z.object({
  animeId: idSchema,
  number: z.number().int().min(1, "Episode number must be at least 1.").max(10000),
  title: z.string().trim().min(1, "Episode title is required.").max(160),
  synopsis: optionalText(2000),
  thumbnailUrl: optionalImageRef,
  durationSeconds: optionalInt(1, 86400),
  airDate: optionalDate,
  airTime: z
    .string()
    .trim()
    .max(5)
    .optional()
    .nullable()
    .refine(
      (value) => !value || /^([01]\d|2[0-3]):[0-5]\d$/.test(value),
      "Use 24-hour time such as 18:30.",
    )
    .transform((value) => value || null),
  isPublished: z.boolean().optional(),
  sourceUrl: optionalVideoRef,
  sourceKind: z.enum(["MP4", "HLS", "EMBED"]).optional(),
  sourceQuality: z
    .enum(["Q240", "Q360", "Q720", "Q1080", "UNKNOWN"])
    .optional(),
  sourceLabel: optionalText(60),
});

export const mediaPayloadSchema = z.object({
  episodeId: idSchema,
  kind: z.enum(["MP4", "HLS", "EMBED"]),
  quality: z.enum(["Q240", "Q360", "Q720", "Q1080", "UNKNOWN"]),
  url: requiredVideoRef,
  label: optionalText(60),
  durationSeconds: optionalInt(1, 86400),
  isDownloadable: z.boolean().optional(),
  isPublished: z.boolean().optional(),
});

export const genrePayloadSchema = z.object({
  name: z.string().trim().min(2, "Genre name is required.").max(60),
  slug: z
    .string()
    .trim()
    .max(70)
    .optional()
    .nullable()
    .refine(
      (value) => !value || slugPattern.test(value),
      "Use lowercase letters, numbers and single hyphens.",
    )
    .transform((value) => value || null),
  description: optionalText(300),
});

export const seasonPayloadSchema = z
  .object({
    name: z.string().trim().min(2, "Season name is required.").max(80),
    year: z.number().int().min(1900).max(2100),
    quarter: z.enum(["WINTER", "SPRING", "SUMMER", "FALL"]),
    startsAt: optionalDate,
    endsAt: optionalDate,
    isCurrent: z.boolean().optional(),
  })
  .refine(
    (value) =>
      !value.startsAt ||
      !value.endsAt ||
      value.endsAt.getTime() >= value.startsAt.getTime(),
    { message: "The end date must be after the start date.", path: ["endsAt"] },
  );

export const schedulePayloadSchema = z.object({
  animeId: idSchema,
  dayOfWeek: z.enum([
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
  ]),
  releaseTime: z
    .string()
    .trim()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour time such as 18:30."),
  timezone: z.string().trim().min(2).max(64).default("UTC"),
  nextEpisodeNumber: optionalInt(1, 10000),
  isActive: z.boolean().optional(),
});

export const userUpdateSchema = z.object({
  name: optionalText(80),
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters.")
    .max(30)
    .regex(
      /^[a-z0-9_]+$/,
      "Use lowercase letters, numbers and underscores only.",
    )
    .optional(),
  email: z
    .string()
    .trim()
    .max(254)
    .refine((value) => emailPattern.test(value), "Enter a valid email address.")
    .optional(),
  image: optionalImageRef,
  role: z.enum(["USER", "ADMIN"]).optional(),
  adminRoleId: z
    .string()
    .trim()
    .max(64)
    .optional()
    .nullable()
    .transform((value) => value || null),
  isActive: z.boolean().optional(),
});

export const reviewDecisionSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
});

export const notificationPayloadSchema = z
  .object({
    title: z.string().trim().min(3, "Title is required.").max(120),
    message: z.string().trim().min(3, "Message is required.").max(1200),
    type: z.enum(["EPISODE", "ANNOUNCEMENT", "ACCOUNT", "SYSTEM"]),
    linkUrl: z
      .string()
      .trim()
      .max(2048)
      .optional()
      .nullable()
      .refine(
        (value) =>
          !value || value.startsWith("/") || httpUrlPattern.test(value),
        "Use a site path such as /anime/example or a full URL.",
      )
      .transform((value) => value || null),
    audience: z.enum(["ALL", "ADMINS", "SPECIFIC"]).default("ALL"),
    audienceUserIds: z.array(idSchema).max(500).optional(),
    isPublished: z.boolean().optional(),
  })
  .refine(
    (value) =>
      value.audience !== "SPECIFIC" ||
      (Array.isArray(value.audienceUserIds) && value.audienceUserIds.length > 0),
    {
      message: "Select at least one recipient for a specific audience.",
      path: ["audienceUserIds"],
    },
  );

export const websiteSettingsSchema = z.object({
  siteName: z.string().trim().min(1, "Site name is required.").max(80),
  tagline: optionalText(140),
  description: optionalText(600),
  logoUrl: optionalImageRef,
  faviconUrl: optionalImageRef,
  ogImageUrl: optionalImageRef,
  seoTitle: optionalText(70),
  seoDescription: optionalText(170),
  contactEmail: z
    .string()
    .trim()
    .max(254)
    .optional()
    .nullable()
    .refine(
      (value) => !value || emailPattern.test(value),
      "Enter a valid email address.",
    )
    .transform((value) => value || null),
  socialLinks: z
    .object({
      x: optionalUrl,
      instagram: optionalUrl,
      youtube: optionalUrl,
      discord: optionalUrl,
      tiktok: optionalUrl,
    })
    .optional(),
  maintenanceMode: z.boolean().optional(),
});

export const adminRolePayloadSchema = z.object({
  name: z.string().trim().min(2, "Role name is required.").max(60),
  key: z
    .string()
    .trim()
    .max(60)
    .optional()
    .nullable()
    .refine(
      (value) => !value || slugPattern.test(value),
      "Use lowercase letters, numbers and single hyphens.",
    )
    .transform((value) => value || null),
  description: optionalText(200),
  permissionKeys: z.preprocess(
    (value) => (value === false || value == null ? [] : value),
    z
      .array(z.string().trim().max(80))
      .max(100)
      .refine(
        (keys) => keys.every((key) => ALL_PERMISSION_KEYS.includes(key)),
        "One or more permissions are not recognised.",
      ),
  ),
});

export const pageViewSchema = z.object({
  path: z
    .string()
    .trim()
    .min(1)
    .max(512)
    .refine((value) => value.startsWith("/"), "Path must start with /."),
  visitorId: z.string().trim().max(64).optional().nullable(),
});
