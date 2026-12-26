export default function SellerListingEditLoading() {
  return (
    <main dir="rtl" className="min-h-screen bg-zinc-100 px-4 py-8">
      <div className="mx-auto max-w-7xl animate-pulse space-y-5">
        <div className="h-8 w-56 rounded-lg bg-zinc-200" />
        <div className="h-14 rounded-xl bg-white" />
        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          <div className="space-y-4 rounded-2xl bg-white p-6">
            <div className="h-10 rounded-lg bg-zinc-200" />
            <div className="h-28 rounded-lg bg-zinc-200" />
            <div className="h-10 rounded-lg bg-zinc-200" />
            <div className="h-48 rounded-lg bg-zinc-200" />
          </div>
          <div className="h-64 rounded-2xl bg-white" />
        </div>
      </div>
    </main>
  );
}
