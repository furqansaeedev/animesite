import AnimeRail from "./AnimeRail";
import SectionHeader from "./SectionHeader";

export default function AnimeSection({
  eyebrow,
  title,
  description,
  href,
  linkLabel,
  items,
  className = "",
}) {
  if (!items?.length) return null;

  return (
    <section className={`shell ${className}`}>
      <SectionHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        href={href}
        linkLabel={linkLabel}
      />
      <div className="mt-6">
        <AnimeRail items={items} />
      </div>
    </section>
  );
}
