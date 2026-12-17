import AdminListingsClient, {
  type AdminListingsInitialData,
  type Listing,
} from "./AdminListingsClient";
import { db } from "@/lib/db";
import { getCurrentUserWithAdminAccess } from "@/lib/auth";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

async function withTimeout<T>(task: Promise<T>, timeoutMs: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      task,
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export default async function AdminListingsPage() {
  const access = await getCurrentUserWithAdminAccess();
  if (!access?.isAdmin) return <AdminListingsClient initialError="دسترسی مدیر برای مشاهده آگهی‌ها تأیید نشد." />;
  if (!access.permissions.includes("listing.read")) {
    return <AdminListingsClient initialError="مجوز listing.read برای این حساب فعال نیست. دسترسی‌های نقش مدیر باید با Seed استاندارد RBAC همگام شود." />;
  }

  let initialData: AdminListingsInitialData | undefined;
  let initialError: string | null = null;

  try {
    const rows = await withTimeout(
      db.listing.findMany({
        where: {},
        select: {
          id: true,
          slug: true,
          title: true,
          shortDesc: true,
          price: true,
          priceType: true,
          listingType: true,
          status: true,
          featured: true,
          verified: true,
          showInLatest: true,
          condition: true,
          province: true,
          city: true,
          year: true,
          workingHours: true,
          viewCount: true,
          favoriteCount: true,
          sellerPhone: true,
          sellerName: true,
          sourceUrl: true,
          sourceSite: true,
          adminNotes: true,
          sellIn7DaysOptIn: true,
          termsAcceptedAt: true,
          termsVersion: true,
          publishedAt: true,
          expiresAt: true,
          soldAt: true,
          createdAt: true,
          brand: { select: { id: true, name: true } },
          category: { select: { id: true, name: true, icon: true } },
          _count: { select: { images: true } },
          images: {
            orderBy: { sortOrder: "asc" },
            take: 1,
            select: { id: true, url: true, isPrimary: true, sortOrder: true },
          },
        },
        orderBy: { createdAt: "desc" },
        take: PAGE_SIZE,
      }),
      2_500,
    );

    if (!rows) {
      initialError = "دریافت اولیه آگهی‌ها بیش از ۲٫۵ ثانیه طول کشید؛ در حال تلاش از مسیر API.";
    } else {
      const listings = rows.map((row) => {
        const { _count, ...listing } = row;
        return {
          ...listing,
          description: null,
          price: listing.price != null ? listing.price.toString() : null,
          imageCount: Number(_count?.images ?? listing.images?.length ?? 0),
          images: (listing.images ?? []).map((image) => ({ ...image })),
        } as unknown as Listing;
      });

      const totalResult = await withTimeout(db.listing.count(), 1_000);
      initialData = {
        listings,
        total: totalResult ?? listings.length,
        stats: null,
      };
    }
  } catch (error) {
    console.error("[admin/listings-page] initial server read failed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    initialError = "دریافت اولیه آگهی‌ها از پایگاه داده ناموفق بود؛ مسیر API نیز برای تلاش مجدد فعال است.";
  }

  return <AdminListingsClient initialData={initialData} initialError={initialError} />;
}
