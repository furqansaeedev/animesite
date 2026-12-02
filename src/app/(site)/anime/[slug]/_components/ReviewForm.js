"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Lock, Star } from "lucide-react";
import { submitReview } from "../actions";

const RATINGS = [
  { value: 10, label: "10 — Masterpiece" },
  { value: 9, label: "9 — Outstanding" },
  { value: 8, label: "8 — Great" },
  { value: 7, label: "7 — Good" },
  { value: 6, label: "6 — Fine" },
  { value: 5, label: "5 — Average" },
  { value: 4, label: "4 — Below average" },
  { value: 3, label: "3 — Poor" },
  { value: 2, label: "2 — Very poor" },
  { value: 1, label: "1 — Not for me" },
];

const STATUS_COPY = {
  PENDING: {
    label: "In review",
    tone: "border-sky-500/25 bg-sky-500/10 text-sky-300",
  },
  APPROVED: {
    label: "Published",
    tone: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
  },
  REJECTED: {
    label: "Not approved",
    tone: "border-red-500/25 bg-red-500/10 text-red-300",
  },
};

export default function ReviewForm({ animeId, slug, existing = null, isAuthenticated }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [rating, setRating] = useState(existing?.rating ?? 8);
  const [body, setBody] = useState(existing?.body ?? "");

  if (!isAuthenticated) {
    return (
      <div className="surface p-6">
        <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
          <Lock className="h-4 w-4 text-gold-300" aria-hidden="true" />
          Write a review
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          Sign in to rate this anime and share your take. New reviews appear
          once the moderation team approves them.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href={`/login?callbackUrl=${encodeURIComponent(`/anime/${slug}`)}`}
            className="btn btn-gold btn-sm"
          >
            Sign in to review
          </Link>
          <Link href="/register" className="btn btn-outline btn-sm">
            Create account
          </Link>
        </div>
      </div>
    );
  }

  const status = existing ? STATUS_COPY[existing.status] ?? null : null;

  const handleSubmit = (event) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await submitReview({
        animeId,
        slug,
        rating: Number(rating),
        body,
      });
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Review submitted for moderation.");
      router.refresh();
    });
  };

  return (
    <form className="surface p-6" onSubmit={handleSubmit}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
          <Star className="h-4 w-4 text-gold-300" aria-hidden="true" />
          {existing ? "Your review" : "Write a review"}
        </h3>
        {status ? (
          <span
            className={`rounded-full border px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.14em] ${status.tone}`}
          >
            {status.label}
          </span>
        ) : null}
      </div>

      <p className="mt-2 text-xs leading-relaxed text-ink-subtle">
        {existing
          ? "Editing and resubmitting sends your review back to moderation."
          : "Reviews are published after moderation."}
      </p>

      <label
        htmlFor="review-rating"
        className="mt-5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted"
      >
        Rating
      </label>
      <select
        id="review-rating"
        value={rating}
        onChange={(event) => setRating(Number(event.target.value))}
        disabled={pending}
        className="input mt-2"
      >
        {RATINGS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <label
        htmlFor="review-body"
        className="mt-5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted"
      >
        Your thoughts
      </label>
      <textarea
        id="review-body"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        disabled={pending}
        rows={5}
        maxLength={2000}
        placeholder="What makes this anime worth watching?"
        className="input mt-2 min-h-32 resize-y"
      />
      <p className="mt-1.5 text-right text-[0.66rem] text-ink-subtle">
        {body.length}/2000
      </p>

      <button
        type="submit"
        disabled={pending}
        className="btn btn-gold mt-4 w-full btn-sm"
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : null}
        {pending
          ? "Submitting…"
          : existing
            ? "Update review"
            : "Submit review"}
      </button>
    </form>
  );
}
