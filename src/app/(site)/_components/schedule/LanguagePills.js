export default function LanguagePills({ languages }) {
  if (!languages?.length) return null;

  return (
    <ul className="mt-auto flex flex-wrap gap-1.5 pt-1">
      {languages.map((language, index) => (
        <li
          key={`${language}-${index}`}
          className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-ink-muted"
        >
          {language}
        </li>
      ))}
    </ul>
  );
}
