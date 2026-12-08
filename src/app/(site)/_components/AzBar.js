import Link from "next/link";

export const AZ_LETTERS = ["#", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")];

export function azHref(letter) {
  // "#" has no clean URL form, so it maps to /browse/hash.
  return letter === "#" ? "/browse/hash" : `/browse/${letter.toLowerCase()}`;
}

export default function AzBar({ active = null, className = "" }) {
  return (
    <nav aria-label="Browse anime from A to Z" className={className}>
      <ul className="flex flex-wrap gap-1.5 sm:gap-2">
        {AZ_LETTERS.map((letter) => {
          const isActive = active === letter;

          return (
            <li key={letter}>
              <Link
                href={azHref(letter)}
                aria-current={isActive ? "page" : undefined}
                className={`grid h-9 w-9 place-items-center rounded-lg border text-xs font-semibold transition duration-200 sm:h-10 sm:w-10 ${
                  isActive
                    ? "border-gold-500/60 bg-gold-500/20 text-gold-100 shadow-[0_0_18px_rgba(212,175,55,0.2)]"
                    : "border-white/10 bg-white/[0.03] text-ink-muted hover:border-gold-500/40 hover:text-gold-200"
                }`}
              >
                {letter}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
