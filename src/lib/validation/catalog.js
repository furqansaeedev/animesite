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

export const progressPayloadSchema = z.object({
  episodeId: z.string().trim().min(1).max(64),
  positionSeconds: z.number().int().min(0).max(86400),
  durationSeconds: z.number().int().min(0).max(86400).nullable().optional(),
  completed: z.boolean().optional(),
});
