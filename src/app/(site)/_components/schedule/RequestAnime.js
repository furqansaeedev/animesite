"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Lightbulb, Loader2, Search, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import PosterImage from "../catalog/PosterImage";

export default function RequestAnime() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [note, setNote] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const openModal = () => {
    setQuery("");
    setNote("");
    setResults([]);
    setSearching(false);
    setError("");
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    const term = query.trim();
    if (term.length < 2) return undefined;

    let active = true;
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      if (!active) return;
      setSearching(true);

      try {
        const response = await fetch(
          `/api/search/suggestions?q=${encodeURIComponent(term)}`,
          { signal: controller.signal },
        );
        const payload = await response.json().catch(() => null);
        if (!active) return;
        setResults(payload?.data?.suggestions ?? []);
      } catch (requestError) {
        if (active && requestError?.name !== "AbortError") setResults([]);
      } finally {
        if (active) setSearching(false);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  const title = query.trim();
  const exactMatch = results.find(
    (result) => result.title.trim().toLowerCase() === title.toLowerCase(),
  );

  const onSubmit = async (event) => {
    event.preventDefault();
    if (title.length < 2 || exactMatch || submitting) return;

    setSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/anime-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, note: note.trim() || undefined }),
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setError(
          payload?.error?.message ??
            "Could not send the request. Please try again.",
        );
        return;
      }

      toast.success("Request sent — thanks for the suggestion.");
      setOpen(false);
      setQuery("");
      setNote("");
      setResults([]);
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        aria-haspopup="dialog"
        className="btn btn-gold fixed bottom-5 left-5 z-30 px-4 text-[0.68rem] uppercase tracking-[0.16em]"
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        Request anime
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-night-950/80 p-4 backdrop-blur-sm sm:items-center"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="request-anime-title"
            onClick={(event) => event.stopPropagation()}
            className="surface relative max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto p-5 sm:p-7"
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close request dialog"
              className="icon-btn absolute right-3 top-3 h-9 w-9"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <p className="eyebrow">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Request anime
            </p>
            <h2
              id="request-anime-title"
              className="mt-3 pr-10 font-display text-2xl font-semibold text-ink"
            >
              Can&apos;t find a title?
            </h2>

            <div className="mt-4 flex gap-2.5 rounded-2xl border border-gold-500/25 bg-gold-500/[0.07] p-3.5">
              <Lightbulb
                className="mt-0.5 h-4 w-4 shrink-0 text-gold-300"
                aria-hidden="true"
              />
              <p className="text-xs leading-relaxed text-ink-muted">
                Quick tip: check the catalog before requesting. If a title is
                already on AIME it appears below as you type — open it instead
                of sending a duplicate.
              </p>
            </div>

            <form onSubmit={onSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="request-title" className="filter-label">
                  Anime title
                </label>
                <div className="relative mt-1.5">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                    aria-hidden="true"
                  />
                  <input
                    id="request-title"
                    autoFocus
                    autoComplete="off"
                    value={query}
                    onChange={(event) => {
                      const value = event.target.value;
                      setQuery(value);
                      if (value.trim().length < 2) {
                        setResults([]);
                        setSearching(false);
                      }
                    }}
                    placeholder="Search AIME or type a new title"
                    className="input pl-10"
                    maxLength={160}
                  />
                  {searching ? (
                    <Loader2
                      className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-gold-300"
                      aria-hidden="true"
                    />
                  ) : null}
                </div>

                {results.length ? (
                  <ul className="mt-2 space-y-1.5">
                    {results.map((result) => (
                      <li key={result.id}>
                        <Link
                          href={`/anime/${result.slug}`}
                          className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] px-2.5 py-2 transition hover:border-gold-500/30 hover:bg-white/[0.06]"
                        >
                          <span className="relative block h-12 w-8 shrink-0 overflow-hidden rounded-md border border-white/10">
                            <PosterImage
                              src={result.posterUrl}
                              alt=""
                              sizes="32px"
                            />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="line-clamp-1 block text-xs font-semibold text-ink">
                              {result.title}
                            </span>
                            <span className="mt-0.5 block text-[0.62rem] text-ink-subtle">
                              {[result.type, result.releaseYear]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                          </span>
                          <span className="shrink-0 rounded-full border border-gold-500/30 bg-gold-500/10 px-2 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.12em] text-gold-200">
                            On AIME
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {exactMatch ? (
                  <p className="mt-2 text-[0.68rem] text-gold-200">
                    {exactMatch.title} is already on AIME — open it above
                    instead of requesting it.
                  </p>
                ) : null}
              </div>

              <div>
                <label htmlFor="request-note" className="filter-label">
                  Note (optional)
                </label>
                <textarea
                  id="request-note"
                  rows={3}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Year, studio or a link that helps us identify it"
                  className="input mt-1.5 resize-y"
                  maxLength={500}
                />
              </div>

              {error ? (
                <p role="alert" className="text-xs text-red-300">
                  {error}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-[0.62rem] text-ink-subtle">
                  Requests are stored for the AIME team to review.
                </p>
                <button
                  type="submit"
                  className="btn btn-gold btn-sm"
                  disabled={title.length < 2 || Boolean(exactMatch) || submitting}
                >
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {submitting ? "Sending…" : "Send request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
