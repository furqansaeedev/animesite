import { z } from "zod";

export const watchlistPayloadSchema = z.object({
  animeId: z
    .string()
    .trim()
    .min(1, "Choose an anime to save.")
    .max(64, "Invalid anime reference."),
});

export const searchSuggestionQuerySchema = z.object({
  q: z.string().trim().max(80),
});

export const animeRequestPayloadSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Enter the anime title (at least 2 characters).")
    .max(160, "Keep the title under 160 characters."),
  note: z
    .string()
    .trim()
    .max(500, "Keep the note under 500 characters.")
    .optional()
    .transform((value) => value || undefined),
});

export const progressPayloadSchema = z.object({
  episodeId: z.string().trim().min(1).max(64),
  positionSeconds: z.number().int().min(0).max(86400),
  durationSeconds: z.number().int().min(0).max(86400).nullable().optional(),
  completed: z.boolean().optional(),
});
