import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { SUPPLY_LISTING_TYPES } from "@/lib/transaction-type-routing";
import { getHomepageListingBundle } from "@/lib/homepage-listing-bundle";

const RUN =
  process.env.DATABASE_URL?.startsWith("postgresql://") ||
  process.env.DATABASE_URL?.startsWith("postgres://");

describe.skipIf(!RUN)("homepage Listing bundle — PostgreSQL parity with Prisma", () => {
  const suffix = `homepage-bundle-parity-${Date.now()}`;
  let sellerId: string | undefined;
  let brandId: string | undefined;
  let categoryId: string | undefined;
  const listingIds: string[] = [];
  const heroIds: string[] = [];

  beforeAll(async () => {
    const seller = await db.user.create({
      data: {
        firstName: "Homepage",
        lastName: "Parity",
        email: `${suffix}@test.local`,
        mobile: `989${String(Date.now()).slice(-8)}`,
        passwordHash: "test-only-not-authenticatable",
        role: "SELLER",
        status: "ACTIVE",
      },
    });
    sellerId = seller.id;

    // Empty brand name + nullable category icon deliberately exercise relation
    // existence independently of nullable/empty selected relation fields.
    const brand = await db.brand.create({
      data: { name: "", slug: `${suffix}-brand` },
    });
    brandId = brand.id;
    const category = await db.category.create({
      data: { name: "Homepage parity", slug: `${suffix}-category`, icon: null },
    });
    categoryId = category.id;

    for (let index = 0; index < 12; index += 1) {
      const row = await db.listing.create({
        data: {
          slug: `${suffix}-listing-${index}`,
          title: `Homepage parity ${index}`,
          sellerId,
          brandId: index === 0 ? brandId : null,
          categoryId: index === 0 ? categoryId : null,
          listingType: index === 10 ? "SERVICE_OFFER" : index === 11 ? "WANTED" : "SALE",
          status: index === 9 ? "DRAFT" : "PUBLISHED",
          featured: index % 2 === 0,
          featuredUntil: index === 2
            ? new Date("2000-01-01T00:00:00.000Z")
            : index === 0
              ? new Date("2099-01-01T00:00:00.000Z")
              : null,
          verified: index % 3 === 0,
          showInLatest: index !== 8,
          publishedAt: new Date(Date.UTC(2099, 0, 1 + index)),
          price: BigInt(1000 + index),
          city: "Parity City",
          province: "Parity Province",
          year: 2020 + index,
          workingHours: 100 + index,
          condition: "USED",
        },
      });
      listingIds.push(row.id);
      if (index === 0 || index === 1) heroIds.push(row.id);
      await db.listingImage.create({
        data: {
          listingId: row.id,
          url: `https://example.test/${suffix}/${index}.jpg`,
          isPrimary: true,
          sortOrder: 0,
        },
      });
    }
  });

  afterAll(async () => {
    if (listingIds.length) {
      await db.listing.deleteMany({ where: { id: { in: listingIds } } });
    }
    if (brandId) await db.brand.delete({ where: { id: brandId } });
    if (categoryId) await db.category.delete({ where: { id: categoryId } });
    if (sellerId) await db.user.delete({ where: { id: sellerId } });
  });

  it("matches the former Prisma sections, ordering, counts, relations and image projection", async () => {
    const listingInclude = {
      brand: { select: { name: true } },
      category: { select: { icon: true } },
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        take: 1,
      },
    } satisfies Prisma.ListingInclude;

    const supply = [...SUPPLY_LISTING_TYPES];
    const [featured, verifiedStrict, verifiedInclusive, latest, stats, hero] =
      await Promise.all([
        db.listing.findMany({
          where: {
            status: "PUBLISHED",
            featured: true,
            OR: [{ featuredUntil: null }, { featuredUntil: { gt: new Date() } }],
            listingType: { in: supply },
          },
          orderBy: [{ publishedAt: { sort: "desc", nulls: "last" } }],
          take: 8,
          include: listingInclude,
        }),
        db.listing.findMany({
          where: { status: "PUBLISHED", verified: true, listingType: { in: supply } },
          orderBy: [{ publishedAt: { sort: "desc", nulls: "last" } }],
          take: 8,
          include: listingInclude,
        }),
        db.listing.findMany({
          where: { status: "PUBLISHED", listingType: { in: supply } },
          orderBy: [{ publishedAt: { sort: "desc", nulls: "last" } }],
          take: 8,
          include: listingInclude,
        }),
        db.listing.findMany({
          where: { status: "PUBLISHED", showInLatest: true, listingType: { in: supply } },
          orderBy: [
            { publishedAt: { sort: "desc", nulls: "last" } },
            { createdAt: "desc" },
          ],
          take: 10,
          include: listingInclude,
        }),
        db.listing.groupBy({
          by: ["featured"],
          where: { status: "PUBLISHED", listingType: { in: supply } },
          _count: { _all: true },
        }),
        db.listing.findMany({
          where: {
            id: { in: heroIds },
            status: "PUBLISHED",
            listingType: { in: supply },
          },
          include: {
            brand: { select: { name: true } },
            images: {
              orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
              take: 1,
            },
          },
        }),
      ]);

    const actual = await getHomepageListingBundle(heroIds);
    const ids = (rows: Array<{ id: string }>) => rows.map((row) => row.id);
    expect(ids(actual.featuredRows)).toEqual(ids(featured));
    expect(ids(actual.featuredRows)).not.toContain(listingIds[2]);
    expect(ids(actual.verifiedStrictRows)).toEqual(ids(verifiedStrict));
    expect(ids(actual.verifiedInclusiveRows)).toEqual(ids(verifiedInclusive));
    expect(ids(actual.latestRows)).toEqual(ids(latest));
    expect(ids(actual.heroCardListingRows).sort()).toEqual(ids(hero).sort());

    const projected = (row: (typeof featured)[number]) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      shortDesc: row.shortDesc,
      description: row.description,
      brand: row.brand,
      price: row.price,
      priceType: row.priceType,
      images: row.images.map(({ url }) => ({ url })),
      category: row.category,
      year: row.year,
      city: row.city,
      province: row.province,
      workingHours: row.workingHours,
      condition: row.condition,
      featured: row.featured,
      verified: row.verified,
      viewCount: row.viewCount,
      publishedAt: row.publishedAt,
    });
    expect(actual.featuredRows).toEqual(featured.map(projected));
    expect(actual.verifiedStrictRows).toEqual(verifiedStrict.map(projected));
    expect(actual.verifiedInclusiveRows).toEqual(verifiedInclusive.map(projected));
    expect(actual.latestRows).toEqual(latest.map(projected));

    expect(
      actual.listingStatsRows
        .map((row) => ({ featured: row.featured, count: row._count._all }))
        .sort((a, b) => Number(a.featured) - Number(b.featured)),
    ).toEqual(
      stats
        .map((row) => ({ featured: row.featured, count: row._count._all }))
        .sort((a, b) => Number(a.featured) - Number(b.featured)),
    );

    const relationFixture = actual.featuredRows.find((row) => row.id === listingIds[0]);
    expect(relationFixture?.brand).toEqual({ name: "" });
    expect(relationFixture?.category).toEqual({ icon: null });
    expect(relationFixture?.images).toHaveLength(1);
  });
});
