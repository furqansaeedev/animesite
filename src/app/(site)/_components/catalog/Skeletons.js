export function CardSkeleton() {
  return (
    <div>
      <div className="skeleton aspect-[2/3] w-full rounded-2xl" />
      <div className="skeleton mt-3 h-4 w-4/5" />
      <div className="skeleton mt-2 h-3 w-1/3" />
    </div>
  );
}

export function GridSkeleton({ count = 12, className = "" }) {
  return (
    <div
      className={`grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 ${className}`}
    >
      {Array.from({ length: count }, (_, index) => (
        <CardSkeleton key={index} />
      ))}
    </div>
  );
}

export function SectionSkeleton() {
  return (
    <div className="shell py-10">
      <div className="skeleton h-3 w-24" />
      <div className="skeleton mt-4 h-6 w-52" />
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }, (_, index) => (
          <CardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div className="shell py-16">
      <div className="skeleton h-3 w-32" />
      <div className="skeleton mt-6 h-12 w-full max-w-2xl" />
      <div className="skeleton mt-4 h-4 w-full max-w-xl" />
      <div className="skeleton mt-2 h-4 w-3/5 max-w-lg" />
      <div className="skeleton mt-8 h-10 w-44 rounded-full" />
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="shell py-12">
      <div className="skeleton h-3 w-28" />
      <div className="skeleton mt-4 h-8 w-64" />
      <div className="skeleton mt-3 h-4 w-full max-w-md" />
      <div className="mt-8">
        <GridSkeleton />
      </div>
    </div>
  );
}
