import Image from "next/image";
import { MessageSquare, Star } from "lucide-react";
import ReviewForm from "./ReviewForm";
import { formatDate, formatRating } from "@/lib/format";

function ReviewerAvatar({ user }) {
  const initial = (user.name || user.username || "?").charAt(0).toUpperCase();

  if (user.image) {
    return (
      <Image
        src={user.image}
        alt=""
        width={36}
        height={36}
        className="h-9 w-9 shrink-0 rounded-full border border-gold-500/30 object-cover"
      />
    );
  }

  return (
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-gold-500/30 bg-gold-500/10 font-display text-sm text-gold-200">
      {initial}
    </span>
  );
}

export default function ReviewsSection({
  animeId,
  slug,
  average,
  count,
  reviews,
  viewerReview,
  isAuthenticated,
}) {
  const averageLabel = count ? formatRating(average) : null;

  return (
    <section id="reviews" className="scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-display text-xl font-semibold text-ink sm:text-2xl">
          Reviews
        </h2>
        {count ? (
          <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-ink-subtle">
            <span className="inline-flex items-center gap-1 text-gold-200">
              <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              {averageLabel}/10
            </span>
            {count === 1 ? "1 review" : `${count} reviews`}
          </p>
        ) : (
          <p className="text-xs uppercase tracking-[0.2em] text-ink-subtle">
            No reviews yet
          </p>
        )}
      </div>

      <div className="mt-5 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          {reviews.length ? (
            <ul className="space-y-4">
              {reviews.map((review) => (
                <li key={review.id} className="surface p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <ReviewerAvatar user={review.user} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">
                          {review.user.name || review.user.username}
                        </p>
                        <p className="text-[0.66rem] uppercase tracking-[0.18em] text-ink-subtle">
                          {formatDate(review.createdAt)}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-gold-500/25 bg-gold-500/10 px-2.5 py-1 text-xs font-semibold text-gold-200">
                      <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                      {review.rating}/10
                    </span>
                  </div>
                  <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-ink-muted">
                    {review.body}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center">
              <MessageSquare
                className="mx-auto h-6 w-6 text-gold-400/80"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-semibold text-ink">
                No published reviews yet
              </p>
              <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-ink-muted">
                Reviews appear here after moderation.{" "}
                {isAuthenticated
                  ? "Share your take to get started."
                  : "Sign in to write the first one."}
              </p>
            </div>
          )}
        </div>

        <ReviewForm
          animeId={animeId}
          slug={slug}
          existing={viewerReview}
          isAuthenticated={isAuthenticated}
        />
      </div>
    </section>
  );
}
