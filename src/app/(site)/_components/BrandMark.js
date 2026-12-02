import Link from "next/link";

export default function BrandMark({ href = "/", size = "md" }) {
  const wordmark = size === "lg" ? "text-3xl" : "text-2xl";
  const mark = size === "lg" ? "h-11 w-11" : "h-9 w-9";

  return (
    <Link href={href} className="group inline-flex items-center gap-2.5" aria-label="AIME home">
      <span
        className={`relative grid ${mark} place-items-center rounded-xl border border-gold-500/40 bg-gradient-to-br from-gold-500/20 to-transparent shadow-gold-glow transition duration-300 group-hover:border-gold-400/60`}
      >
        <span className="h-2.5 w-2.5 rotate-45 rounded-[2px] bg-gradient-to-br from-gold-200 to-gold-500" />
      </span>
      <span className={`gold-text font-display ${wordmark} font-semibold tracking-[0.32em]`}>
        AIME
      </span>
    </Link>
  );
}
