"use client";

import { useState } from "react";
import AnimeGrid from "../catalog/AnimeGrid";
import SectionHeader from "../catalog/SectionHeader";

export default function GenreExplorer({ sections }) {
  const [activeId, setActiveId] = useState(sections[0]?.genre.id ?? null);
  const active =
    sections.find((section) => section.genre.id === activeId) ?? sections[0];

  if (!active) return null;

  return (
    <section id="genres" className="shell scroll-mt-24 py-10">
      <SectionHeader
        eyebrow="Browse by genre"
        title="Find your next obsession"
        description="Pick a genre and AIME shows only the published titles tagged with it. Nothing from other categories is mixed in."
      />

      <div
        role="tablist"
        aria-label="Browse anime by genre"
        className="no-scrollbar -mx-1 mt-6 flex gap-2 overflow-x-auto px-1 pb-1"
      >
        {sections.map(({ genre }) => {
          const selected = genre.id === active.genre.id;

          return (
            <button
              key={genre.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveId(genre.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                selected
                  ? "border-gold-500/50 bg-gold-500/15 text-gold-200"
                  : "border-white/10 bg-white/[0.03] text-ink-muted hover:border-gold-500/30 hover:text-ink"
              }`}
            >
              {genre.name}
              <span
                className={`text-[0.62rem] font-semibold ${
                  selected ? "text-gold-300" : "text-ink-subtle"
                }`}
              >
                {genre.animeCount}
              </span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" className="mt-6 animate-fade-in">
        <AnimeGrid key={active.genre.id} items={active.items} />
      </div>
    </section>
  );
}
