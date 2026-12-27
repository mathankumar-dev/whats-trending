export function AudioCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-zinc-800/80 bg-[#111113]">
      <div className="aspect-video w-full skeleton-shimmer" />
      <div className="flex flex-1 flex-col gap-3 p-3">
        <div className="space-y-2">
          <div className="h-3.5 w-4/5 rounded skeleton-shimmer" />
          <div className="h-3 w-1/2 rounded skeleton-shimmer" />
        </div>
        <div className="mt-auto space-y-1.5 pt-1">
          <div className="h-8 w-full rounded-lg skeleton-shimmer" />
          <div className="h-8 w-full rounded-lg skeleton-shimmer" />
        </div>
      </div>
    </div>
  );
}

export function CharacterCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-zinc-800/80 bg-[#111113]">
      <div className="aspect-[3/4] w-full skeleton-shimmer" />
      <div className="space-y-2.5 p-3">
        <div className="h-3.5 w-3/4 rounded skeleton-shimmer" />
        <div className="h-3 w-1/2 rounded skeleton-shimmer" />
        <div className="h-8 w-full rounded-lg skeleton-shimmer" />
      </div>
    </div>
  );
}

export function AudioSectionSkeleton() {
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-5 w-44 rounded skeleton-shimmer" />
          <div className="h-3.5 w-64 rounded skeleton-shimmer" />
        </div>
        <div className="h-6 w-28 rounded-md skeleton-shimmer" />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-8 w-24 rounded-lg skeleton-shimmer" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4 2xl:grid-cols-5">
        {Array.from({ length: 8 }).map((_, i) => (
          <AudioCardSkeleton key={i} />
        ))}
      </div>
    </section>
  );
}

export function CharacterSectionSkeleton() {
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-5 w-52 rounded skeleton-shimmer" />
          <div className="h-3.5 w-60 rounded skeleton-shimmer" />
        </div>
        <div className="h-9 w-56 rounded-lg skeleton-shimmer" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4 2xl:grid-cols-5">
        {Array.from({ length: 10 }).map((_, i) => (
          <CharacterCardSkeleton key={i} />
        ))}
      </div>
    </section>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-[#0a0a0b]">
      <div className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#0a0a0b]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg skeleton-shimmer" />
            <div className="space-y-1.5">
              <div className="h-4 w-28 rounded skeleton-shimmer" />
              <div className="hidden h-2.5 w-48 rounded skeleton-shimmer sm:block" />
            </div>
          </div>
          <div className="h-9 w-full max-w-md rounded-lg skeleton-shimmer" />
          <div className="hidden h-9 w-24 rounded-lg skeleton-shimmer sm:block" />
        </div>
      </div>

      <main className="mx-auto grid max-w-[1600px] grid-cols-1 items-start gap-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 xl:grid-cols-[minmax(0,1fr)_356px]">
        <div className="space-y-12">
          <AudioSectionSkeleton />
          <CharacterSectionSkeleton />
        </div>
        <aside className="hidden xl:block">
          <div className="h-[580px] rounded-xl border border-zinc-800/80 bg-[#111113] p-4">
            <div className="space-y-4">
              <div className="h-5 w-40 rounded skeleton-shimmer" />
              <div className="h-10 w-full rounded-lg skeleton-shimmer" />
              <div className="grid grid-cols-2 gap-2.5">
                <div className="aspect-[4/3] rounded-lg skeleton-shimmer" />
                <div className="aspect-[4/3] rounded-lg skeleton-shimmer" />
              </div>
              <div className="h-32 w-full rounded-lg skeleton-shimmer" />
              <div className="h-9 w-full rounded-lg skeleton-shimmer" />
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
