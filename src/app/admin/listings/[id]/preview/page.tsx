import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, Eye } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUserWithAdminAccess } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Args = { params: Promise<{ id: string }> };

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "پیش‌نویس",
  PENDING: "در انتظار بررسی",
  REJECTED: "نیازمند اصلاح",
  PUBLISHED: "منتشرشده",
  PAUSED: "متوقف‌شده",
  SOLD: "فروخته‌شده",
};

export default async function AdminListingPreviewPage({ params }: Args) {
  const { id } = await params;
  const access = await getCurrentUserWithAdminAccess();

  if (!access) redirect("/login");
  if (!access.isAdmin || !access.permissions.includes("listing.read")) notFound();

  const listing = await db.listing.findUnique({
    where: { id },
    include: {
      brand: { select: { name: true } },
      category: { select: { name: true, icon: true } },
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        select: { id: true, url: true, alt: true },
      },
    },
  });

  if (!listing) notFound();

  const price = listing.price != null ? listing.price.toString() : "";
  const statusLabel = STATUS_LABELS[listing.status] ?? listing.status;

  return (
    <main dir="rtl" className="min-h-screen bg-zinc-950 px-4 py-8 text-white sm:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-zinc-400">پیش‌نمایش مدیریتی آگهی</p>
            <h1 className="mt-1 text-xl font-bold">{listing.title}</h1>
          </div>
          <Link href="/admin/listings" className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-sm hover:bg-white/10">
            <ArrowRight className="h-4 w-4" /> بازگشت به مدیریت آگهی‌ها
          </Link>
        </div>

        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-100">
          <Eye className="h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold">{statusLabel}</p>
            <p className="mt-1 text-sm text-amber-100/80">
              این پیش‌نمایش فقط برای مدیران دارای مجوز مشاهدهٔ آگهی است. بازکردن آن وضعیت انتشار آگهی را تغییر نمی‌دهد.
            </p>
          </div>
        </div>

        <article className="overflow-hidden rounded-3xl border border-white/10 bg-zinc-900">
          <div className="grid gap-0 md:grid-cols-[1.15fr_1fr]">
            <div className="bg-black">
              {listing.images.length ? (
                <div className="grid gap-2 p-3">
                  <img src={listing.images[0].url} alt={listing.images[0].alt ?? listing.title} className="aspect-[4/3] w-full rounded-2xl object-cover" />
                  {listing.images.length > 1 && (
                    <div className="grid grid-cols-4 gap-2">
                      {listing.images.slice(1).map((image) => (
                        <img key={image.id} src={image.url} alt={image.alt ?? listing.title} className="aspect-square w-full rounded-lg object-cover" />
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center text-7xl">{listing.category?.icon ?? "📷"}</div>
              )}
            </div>
            <div className="p-6 sm:p-8">
              <div className="mb-3 flex flex-wrap gap-2 text-xs text-zinc-300">
                {listing.category?.name && <span className="rounded-full bg-white/10 px-3 py-1">{listing.category.name}</span>}
                {listing.brand?.name && <span className="rounded-full bg-white/10 px-3 py-1">{listing.brand.name}</span>}
                <span className="rounded-full bg-white/10 px-3 py-1">{listing.listingType}</span>
              </div>
              <h2 className="text-2xl font-black leading-relaxed">{listing.title}</h2>
              {listing.shortDesc && <p className="mt-3 leading-8 text-zinc-300">{listing.shortDesc}</p>}
              <p className="mt-6 text-xl font-bold text-orange-400">{price ? `${price} تومان` : "تماس بگیرید"}</p>
              <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
                {listing.province && <div className="rounded-xl bg-white/5 p-3"><span className="text-zinc-400">استان</span><p className="mt-1">{listing.province}</p></div>}
                {listing.city && <div className="rounded-xl bg-white/5 p-3"><span className="text-zinc-400">شهر</span><p className="mt-1">{listing.city}</p></div>}
                {listing.condition && <div className="rounded-xl bg-white/5 p-3"><span className="text-zinc-400">وضعیت کالا</span><p className="mt-1">{listing.condition}</p></div>}
                {listing.year && <div className="rounded-xl bg-white/5 p-3"><span className="text-zinc-400">سال ساخت</span><p className="mt-1">{listing.year}</p></div>}
                {listing.workingHours != null && <div className="rounded-xl bg-white/5 p-3"><span className="text-zinc-400">ساعت کارکرد</span><p className="mt-1">{listing.workingHours.toLocaleString("fa-IR")}</p></div>}
              </div>
            </div>
          </div>
          {listing.description && (
            <section className="border-t border-white/10 p-6 sm:p-8">
              <h3 className="mb-3 text-lg font-bold">توضیحات آگهی</h3>
              <p className="whitespace-pre-wrap leading-8 text-zinc-300">{listing.description}</p>
            </section>
          )}
        </article>
      </div>
    </main>
  );
}
