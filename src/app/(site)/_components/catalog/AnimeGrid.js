import AnimeCard from "./AnimeCard";

export default function AnimeGrid({ items, className = "" }) {
  return (
    <div
      className={`grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 ${className}`}
    >
      {items.map((anime, index) => (
        <AnimeCard key={anime.id} anime={anime} priority={index < 4} />
      ))}
    </div>
  );
}
