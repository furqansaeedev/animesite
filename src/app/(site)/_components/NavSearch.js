"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Search, X } from "lucide-react";
import PosterImage from "./catalog/PosterImage";
import { ANIME_TYPE_LABELS } from "@/lib/anime-meta";
import { formatRating } from "@/lib/format";

export default function NavSearch() {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [state, setState] = useState({ query: "", items: [], loading: false });
  const [activeIndex, setActiveIndex] = useState(-1);

  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const trimmedQuery = query.trim();

  const suggestions = state.query === trimmedQuery ? state.items : [];
  const loading = state.query === trimmedQuery && state.loading;
  const showPanel = open && trimmedQuery.length >= 2;
  const activeSuggestion =
    activeIndex >= 0 && activeIndex < suggestions.length
      ? suggestions[activeIndex]
      : null;

  useEffect(() => {
    if (!open) return;

    const frame = requestAnimationFrame(() => inputRef.current?.focus());

    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        setActiveIndex(-1);
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (trimmedQuery.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setState({ query: trimmedQuery, items: [], loading: true });
      try {
        const response = await fetch(
          `/api/search/suggestions?q=${encodeURIComponent(trimmedQuery)}`,
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error("Suggestion request failed");
        const payload = await response.json();
        setState({
          query: trimmedQuery,
          items: payload?.data?.suggestions ?? [],
          loading: false,
        });
        setActiveIndex(-1);
      } catch (error) {
        if (error.name !== "AbortError") {
          setState({ query: trimmedQuery, items: [], loading: false });
        }
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmedQuery]);

  const close = () => {
    setOpen(false);
    setActiveIndex(-1);
  };

  const submit = () => {
    const value = trimmedQuery;
    close();
    setQuery("");
    setState({ query: "", items: [], loading: false });
    if (value) {
      router.push(`/search?q=${encodeURIComponent(value)}`);
    } else {
      router.push("/series");
    }
  };

  const openAnime = (slug) => {
    close();
    setQuery("");
    setState({ query: "", items: [], loading: false });
    router.push(`/anime/${slug}`);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      inputRef.current?.blur();
      return;
    }

    if (!showPanel) return;

    if (event.key === "ArrowDown" && suggestions.length) {
      event.preventDefault();
      setActiveIndex((current) => (current + 1) % suggestions.length);
    } else if (event.key === "ArrowUp" && suggestions.length) {
      event.preventDefault();
      setActiveIndex(
        (current) => (current - 1 + suggestions.length) % suggestions.length,
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (activeSuggestion) {
        openAnime(activeSuggestion.slug);
      } else {
        submit();
      }
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={`icon-btn ${open ? "text-gold-200" : ""}`}
        aria-label={open ? "Close search" : "Search"}
        aria-expanded={open}
        aria-controls={open ? "nav-search-panel" : undefined}
      >
        <Search className="h-5 w-5" aria-hidden="true" />
      </button>

      {open ? (
        <div
          id="nav-search-panel"
          className="fixed left-3 right-3 top-[4.6rem] z-50 overflow-hidden rounded-2xl border border-white/10 bg-night-900/95 shadow-card backdrop-blur-xl animate-fade-in sm:absolute sm:left-auto sm:right-0 sm:top-[calc(100%+0.85rem)] sm:w-[min(26rem,calc(100vw-1.5rem))]"
        >
          <form
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
            className="border-b border-white/5 p-2"
          >
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(-1);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Search anime, series, movies…"
                aria-label="Search the catalog"
                role="combobox"
                aria-expanded={showPanel}
                aria-controls={showPanel ? "nav-search-suggestions" : undefined}
                aria-autocomplete="list"
                aria-activedescendant={
                  activeIndex >= 0
                    ? `nav-search-suggestion-${activeIndex}`
                    : undefined
                }
                className="w-full rounded-xl border border-white/10 bg-night-950/80 py-2.5 pl-10 pr-9 text-sm text-ink placeholder:text-ink-subtle focus:border-gold-500/60 focus:bg-night-950 focus:outline-none focus:ring-2 focus:ring-gold-500/20"
              />
              {loading ? (
                <Loader2
                  className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-ink-subtle"
                  aria-hidden="true"
                />
              ) : query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setActiveIndex(-1);
                    inputRef.current?.focus();
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-subtle transition hover:text-ink"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </form>

          {trimmedQuery.length < 2 ? (
            <p className="px-4 py-4 text-xs text-ink-subtle">
              Type at least two characters to see live suggestions.
            </p>
          ) : (
            <>
              {!loading && !suggestions.length ? (
                <p className="px-4 py-4 text-sm text-ink-subtle">
                  No titles match “{trimmedQuery}”.
                </p>
              ) : null}

              {suggestions.length ? (
                <ul
                  id="nav-search-suggestions"
                  role="listbox"
                  aria-label="Search suggestions"
                  className="no-scrollbar max-h-[21rem] overflow-y-auto p-1.5"
                >
                  {suggestions.map((suggestion, index) => {
                    const rating = formatRating(suggestion.rating);

                    return (
                      <li
                        key={suggestion.id}
                        role="option"
                        aria-selected={index === activeIndex}
                      >
                        <button
                          type="button"
                          id={`nav-search-suggestion-${index}`}
                          onClick={() => openAnime(suggestion.slug)}
                          onMouseEnter={() => setActiveIndex(index)}
                          className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition ${
                            index === activeIndex ? "bg-white/5" : "hover:bg-white/5"
                          }`}
                        >
                          <span className="relative block h-12 w-9 shrink-0 overflow-hidden rounded-md border border-white/10">
                            <PosterImage
                              src={suggestion.posterUrl}
                              alt={`${suggestion.title} poster`}
                              sizes="36px"
                            />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="line-clamp-1 block text-sm font-semibold text-ink">
                              {suggestion.title}
                            </span>
                            <span className="mt-0.5 block text-[0.66rem] text-ink-subtle">
                              {[
                                ANIME_TYPE_LABELS[suggestion.type] ?? suggestion.type,
                                suggestion.releaseYear,
                                rating ? `★ ${rating}` : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                          </span>
                          <ArrowRight
                            className="h-3.5 w-3.5 shrink-0 text-ink-subtle"
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : null}

              <div className="border-t border-white/5 p-2">
                <button
                  type="button"
                  onClick={submit}
                  className="inline-flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-gold-200 transition hover:bg-white/5"
                >
                  <span className="inline-flex items-center gap-2">
                    <Search className="h-3.5 w-3.5" aria-hidden="true" />
                    Search for “{trimmedQuery}”
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
