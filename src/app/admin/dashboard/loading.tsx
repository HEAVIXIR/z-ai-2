export default function DashboardLoading() {
  return (
    <div aria-busy="true" aria-label="در حال بارگذاری مرکز فرماندهی" className="space-y-6">
      <header className="space-y-2">
        <div className="h-9 w-56 animate-pulse rounded-lg bg-zinc-200" />
        <div className="h-4 w-72 max-w-full animate-pulse rounded bg-zinc-200" />
      </header>

      <section aria-label="آمار سامانه" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="rounded-2xl border border-zinc-200 bg-white p-4">
            <div className="h-3 w-24 animate-pulse rounded bg-zinc-200" />
            <div className="mt-3 h-8 w-20 animate-pulse rounded bg-zinc-100" />
          </div>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, index) => (
          <div key={index} className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-4">
            <div className="h-5 w-36 animate-pulse rounded bg-zinc-200" />
            {Array.from({ length: 4 }, (_, row) => (
              <div key={row} className="h-4 w-full animate-pulse rounded bg-zinc-100" />
            ))}
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="h-6 w-32 animate-pulse rounded bg-zinc-200" />
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="min-h-24 animate-pulse rounded-xl bg-zinc-100" />
          ))}
        </div>
      </section>
    </div>
  );
}
