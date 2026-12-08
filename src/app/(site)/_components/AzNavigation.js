import AzBar from "./AzBar";

export default function AzNavigation() {
  return (
    <section aria-labelledby="az-navigation-heading" className="shell pt-16">
      <div className="surface relative overflow-hidden p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-gold-500/[0.07] via-transparent to-midnight-600/20"
        />
        <div className="relative">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Browse the catalog</p>
              <h2
                id="az-navigation-heading"
                className="mt-3 font-display text-xl font-semibold text-ink sm:text-2xl"
              >
                Quick A to Z Navigation
              </h2>
            </div>
            <p className="text-xs text-ink-subtle">
              Jump straight to titles by their first character.
            </p>
          </div>
          <AzBar className="mt-6" />
        </div>
      </div>
    </section>
  );
}
