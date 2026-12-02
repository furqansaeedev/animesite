import AnimeCard from "./AnimeCard";

export default function AnimeRail({ items }) {
  return (
    <div className="rail">
      {items.map((anime, index) => (
        <AnimeCard
          key={anime.id}
          anime={anime}
          priority={index < 2}
          className="w-40 shrink-0 snap-start sm:w-44"
        />
      ))}
    </div>
  );
}
