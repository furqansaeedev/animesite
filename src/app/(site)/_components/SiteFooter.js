import BrandMark from "./BrandMark";

export default function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-white/5 bg-night-950/70">
      <div className="shell py-14">
        <div className="max-w-sm">
          <BrandMark size="lg" />
          <p className="mt-5 text-sm leading-relaxed text-ink-muted">
            A premium anime discovery experience built around authorized content,
            a real catalog and a midnight navy, gold-lit design system.
          </p>
        </div>
      </div>

      <div className="border-t border-white/5">
        <div className="shell flex flex-col gap-3 py-6 text-xs text-ink-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 AIME. All rights reserved.</p>
          <p>
            Anime titles, artwork and media belong to their respective rights
            holders.
          </p>
        </div>
      </div>
    </footer>
  );
}
