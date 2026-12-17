import type { Prisma } from "@prisma/client";

/**
 * Exclude unmistakable demo/test fixtures from public homepage inventory.
 * Real listings remain visible regardless of price or verification status.
 */
export const PUBLIC_HOME_LISTING_FILTER: Prisma.ListingWhereInput = {
  NOT: [
    { title: { startsWith: "نمونه نمایشی" } },
    { description: { contains: "آگهی نمونه برای بررسی" } },
    { slug: { startsWith: "phase-cat-" } },
  ],
};
