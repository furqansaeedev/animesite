import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { Bookmark, Compass, Play, PlayCircle, Sparkles } from "lucide-react";
import AnimeSection from "./_components/catalog/AnimeSection";
import EmptyState from "./_components/catalog/EmptyState";
import PosterImage from "./_components/catalog/PosterImage";
import SectionHeader from "./_components/catalog/SectionHeader";
import { HeroSkeleton, SectionSkeleton } from "./_components/catalog/Skeletons";
import AzNavigation from "./_components/AzNavigation";
import BrandHero from "./_components/home/BrandHero";
import ContinueWatchingSection from "./_components/home/ContinueWatchingSection";
import EpisodeCard from "./_components/home/EpisodeCard";
import FeaturedHero from "./_components/home/FeaturedHero";
import GenreExplorer from "./_components/home/GenreExplorer";
import RecommendedSection from "./_components/home/RecommendedSection";
import {
  getContinueWatching,
  getFeaturedAnime,
  getGenreSections,
  getLatestAnime,
  getRankedAnime,
  getRecentEpisodes,
  getSeasonalAnime,
  getTopRatedAnime,
} from "@/lib/catalog";
import { getCurrentUser } from "@/lib/getCurrentUser";
import { getPrisma } from "@/lib/prisma";
import { getSeasonLabel } from "@/lib/anime-meta";

const PILLARS = [
  {
    icon: Compass,
    title: "Discover with intent",
    copy: "Filter by genre, year, type and status, or sort by popularity, rating and release date — all backed by real catalog queries.",
  },
  {
    icon: Play,
    title: "Watch without friction",
    copy: "Move between episodes with clear navigation, playback progress and a continue-watching list that follows your account.",
  },
  {
    icon: Bookmark,
    title: "Keep your place",
    copy: "Watchlists, watch history and release notifications stay attached to you from the first episode.",
  },
];

async function HomeHero() {
  await connection();
  const [featured, user] = await Promise.all([
    getFeaturedAnime(getPrisma()),
    getCurrentUser(),
  ]);

  if (!featured.length) {
    return <BrandHero isAuthenticated={Boolean(user)} />;
  }

  return <FeaturedHero items={featured} />;
}

async function HomeCatalogSections() {
  await connection();
  const prisma = getPrisma();
  const user = await getCurrentUser();
  const trendingSince = new Date();
  trendingSince.setDate(trendingSince.getDate() - 14);

  const [trending, popular, latest, recentEpisodes, topRated, seasonal, genreSections] =
    await Promise.all([
      getRankedAnime(prisma, { take: 10, since: trendingSince }),
      getRankedAnime(prisma, { take: 10 }),
      getLatestAnime(prisma, 10),
      getRecentEpisodes(prisma, 8),
      getTopRatedAnime(prisma, 10),
      getSeasonalAnime(prisma, 10),
      getGenreSections(prisma),
    ]);

  const hasCatalog =
    trending.length ||
    popular.length ||
    latest.length ||
    recentEpisodes.length ||
    topRated.length ||
    seasonal.items.length ||
    genreSections.length;

  if (!hasCatalog) {
    return (
      <div className="shell py-16">
        <EmptyState
          icon={Compass}
          title="The catalog is being curated"
          description="AIME lists a title only once it is real and published. New anime, episodes and schedules will appear here as the editorial team adds them."
          action={
            user
              ? { href: "/series", label: "Browse the catalog" }
              : { href: "/register", label: "Create your account" }
          }
        />
      </div>
    );
  }

  const seasonLabel = getSeasonLabel(seasonal.season);

  return (
    <div className="divide-y divide-white/5 border-b border-white/5">
      <AnimeSection
        eyebrow="Trending now"
        title="What AIME is watching this week"
        description="Ranked by watchlist saves and viewing activity from the last 14 days."
        href="/series?sort=popular"
        items={trending}
        className="py-10"
      />

      <AnimeSection
        eyebrow="Popular"
        title="All-time favourites"
        description="The titles the AIME community returns to most, based on real watchlist and viewing activity."
        href="/series?sort=popular"
        items={popular}
        className="py-10"
      />

      <AnimeSection
        eyebrow="Latest additions"
        title="New in the catalog"
        href="/series?sort=newest"
        items={latest}
        className="py-10"
      />

      {recentEpisodes.length ? (
        <section className="shell py-10">
          <SectionHeader
            eyebrow="Fresh episodes"
            title="Recently released"
            description="The newest published episodes across the catalog."
            href="/schedule"
            linkLabel="Release schedule"
          />
          <div className="rail mt-6">
            {recentEpisodes.map((episode) => (
              <EpisodeCard key={episode.id} episode={episode} />
            ))}
          </div>
        </section>
      ) : null}

      <AnimeSection
        eyebrow="Top rated"
        title="Highest rated anime"
        description="Sorted by the catalogue rating field — no invented scores."
        href="/series?sort=rating"
        items={topRated}
        className="py-10"
      />

      <AnimeSection
        eyebrow="Seasonal"
        title={seasonLabel ? `${seasonLabel} anime` : "Current season"}
        href="/series?sort=newest"
        items={seasonal.items}
        className="py-10"
      />

      {genreSections.length ? <GenreExplorer sections={genreSections} /> : null}
    </div>
  );
}

async function HomeClosingCta() {
  await connection();
  const user = await getCurrentUser();

  if (user) {
    const entries = await getContinueWatching(getPrisma(), user.id, 3);

    return (
      <section className="shell pb-24">
        <div className="surface relative overflow-hidden p-8 sm:p-12">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-gold-500/10 via-transparent to-midnight-600/20"
          />
          <div className="relative space-y-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-xl">
                <p className="eyebrow">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Welcome back{user.username ? `, ${user.username}` : ""}
                </p>
                <h2 className="mt-4 text-2xl font-semibold sm:text-3xl">
                  {entries.length
                    ? "Pick up where you left off."
                    : "Your next story is waiting."}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                  {entries.length
                    ? "Jump straight back into the episode you paused — your place and progress follow your account."
                    : "Start any episode and AIME remembers your place, so the next visit picks up right where you stopped."}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/history" className="btn btn-gold">
                  <PlayCircle className="h-4 w-4" aria-hidden="true" />
                  Continue watching
                </Link>
              </div>
            </div>

            {entries.length ? (
              <div className="grid gap-3 sm:grid-cols-3">
                {entries.map((entry) => {
                  const { anime } = entry.episode;
                  const image =
                    entry.episode.thumbnailUrl ??
                    anime.bannerUrl ??
                    anime.thumbnailUrl ??
                    anime.posterUrl;
                  const duration =
                    entry.durationSeconds ?? entry.episode.durationSeconds;
                  const percent =
                    duration && duration > 0
                      ? Math.min(
                          100,
                          Math.max(
                            1,
                            Math.round((entry.positionSeconds / duration) * 100),
                          ),
                        )
                      : null;

                  return (
                    <Link
                      key={entry.id}
                      href={`/watch/${anime.slug}?ep=${entry.episode.number}`}
                      className="group flex items-center gap-3 rounded-xl border border-white/5 bg-night-950/40 p-2.5 transition hover:border-gold-500/30"
                    >
                      <span className="relative block h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-midnight-900">
                        <PosterImage
                          src={image}
                          alt={`${anime.title} episode ${entry.episode.number}`}
                          sizes="96px"
                        />
                        {percent ? (
                          <span className="absolute inset-x-0 bottom-0 h-1 bg-white/10">
                            <span
                              className="block h-full bg-gradient-to-r from-gold-400 to-gold-600"
                              style={{ width: `${percent}%` }}
                            />
                          </span>
                        ) : null}
                      </span>
                      <span className="min-w-0">
                        <span className="line-clamp-1 block text-sm font-semibold text-ink transition group-hover:text-gold-200">
                          {anime.title}
                        </span>
                        <span className="mt-0.5 line-clamp-1 block text-xs text-ink-subtle">
                          Episode {entry.episode.number}
                        </span>
                        <span className="mt-1 block text-[0.64rem] font-semibold uppercase tracking-[0.16em] text-gold-300">
                          {percent ? `${percent}% watched` : "Resume"}
                        </span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="shell pb-24">
      <div className="surface relative overflow-hidden p-8 sm:p-12">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-gold-500/10 via-transparent to-midnight-600/20"
        />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <p className="eyebrow">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Season ready
            </p>
            <h2 className="mt-4 text-2xl font-semibold sm:text-3xl">
              Built for the way you actually watch.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Sign in to keep your progress, watchlist and release alerts in one
              place. Every list, filter and schedule comes straight from the
              AIME catalog.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/login" className="btn btn-gold">
              Sign in
            </Link>
            <Link href="/register" className="btn btn-outline">
              Join AIME
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <>
      <Suspense fallback={<HeroSkeleton />}>
        <HomeHero />
      </Suspense>

      <Suspense fallback={null}>
        <ContinueWatchingSection />
      </Suspense>

      <Suspense fallback={<SectionSkeleton />}>
        <HomeCatalogSections />
      </Suspense>

      <Suspense fallback={null}>
        <RecommendedSection />
      </Suspense>

      <section className="shell py-16">
        <div className="hairline" />
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {PILLARS.map(({ icon: Icon, title, copy }) => (
            <article key={title} className="surface surface-hover p-7">
              <span className="grid h-11 w-11 place-items-center rounded-xl border border-gold-500/30 bg-gold-500/10 text-gold-300">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-6 text-lg font-semibold text-ink">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <Suspense fallback={null}>
        <HomeClosingCta />
      </Suspense>

      <AzNavigation />
    </>
  );
}
