import { describe, expect, it } from "vitest";
import {
  buildPrivateAuctionDto,
  buildPrivateTechnicalAttributes,
} from "@/lib/private-auction-dto";

describe("private auction response allowlist", () => {
  it("returns only technical data, seller expected price, expiry, opaque reference and the invitee's own offer", () => {
    const dto = buildPrivateAuctionDto({
      reference: "opaque-auction-ref",
      expiresAt: new Date("2026-12-13T10:00:00.000Z"),
      sellerExpectedPrice: 12_500_000n,
      technicalAttributes: [{ label: "سال ساخت", value: "2020", unit: null }],
      status: "LIVE",
      viewerMode: "INVITEE",
      canBid: true,
      ownOffer: { amount: 13_000_000n, createdAt: new Date("2026-12-12T10:00:00.000Z") },
      rankedOffers: [{ amount: 99_000_000n, createdAt: new Date() }],
      canSellerDecide: true,
      sellerDecision: "ACCEPTED",
    } as Parameters<typeof buildPrivateAuctionDto>[0] & Record<string, unknown>);

    expect(Object.keys(dto).sort()).toEqual([
      "canBid", "expiresAt", "ownOffer", "reference",
      "sellerExpectedPrice", "status", "technicalAttributes",
    ].sort());
    expect(dto.ownOffer?.amount).toBe("13000000");
    expect(JSON.stringify(dto)).not.toMatch(/sellerId|bidderId|bidderName|bidderPhone|winnerName|listingId|slug|image|city|province/i);
    expect(dto).not.toHaveProperty("rankedOffers");
  });

  it("returns seller offers ranked anonymously without bidder or bid identifiers", () => {
    const dto = buildPrivateAuctionDto({
      reference: "opaque-auction-ref",
      expiresAt: new Date("2026-12-13T10:00:00.000Z"),
      sellerExpectedPrice: 12_500_000n,
      technicalAttributes: [],
      status: "ENDED",
      viewerMode: "SELLER",
      rankedOffers: [
        { amount: 14_000_000n, createdAt: new Date("2026-12-12T09:00:00.000Z") },
        { amount: 13_500_000n, createdAt: new Date("2026-12-12T08:00:00.000Z") },
      ],
      canSellerDecide: true,
      sellerDecision: "PENDING",
    });

    expect(dto.rankedOffers?.map((offer) => offer.rank)).toEqual([1, 2]);
    expect(dto.rankedOffers?.[0].amount).toBe("14000000");
    expect(dto.rankedOffers?.[0]).not.toHaveProperty("bidderName");
    expect(dto.rankedOffers?.[0]).not.toHaveProperty("bidderId");
    expect(dto.rankedOffers?.[0]).not.toHaveProperty("id");
    expect(dto).not.toHaveProperty("ownOffer");
  });

  it("excludes identifying, location, media, file and URL attributes from technical details", () => {
    const attributes = buildPrivateTechnicalAttributes({
      categoryName: "ماشین‌آلات راه‌سازی",
      brandName: "Brand",
      modelName: "Model",
      year: 2020,
      workingHours: 1200,
      condition: "USED",
      attributeValues: [
        {
          key: "operating_weight", type: "DECIMAL", name: "وزن عملیاتی",
          labelFa: "وزن عملیاتی", visibleOnDetail: true, unit: "ton",
          textValue: null, numberValue: 20, booleanValue: null, dateValue: null,
          valueUnit: null, optionId: null, options: [],
        },
        {
          key: "serial_number", type: "TEXT", name: "شماره سریال",
          labelFa: "شماره سریال", visibleOnDetail: true, unit: null,
          textValue: "SN-123", numberValue: null, booleanValue: null, dateValue: null,
          valueUnit: null, optionId: null, options: [],
        },
        {
          key: "seller_phone", type: "PHONE", name: "تلفن فروشنده",
          labelFa: "تلفن فروشنده", visibleOnDetail: true, unit: null,
          textValue: "09120000000", numberValue: null, booleanValue: null, dateValue: null,
          valueUnit: null, optionId: null, options: [],
        },
        {
          key: "machine_location", type: "LOCATION", name: "موقعیت",
          labelFa: "موقعیت", visibleOnDetail: true, unit: null,
          textValue: "تهران", numberValue: null, booleanValue: null, dateValue: null,
          valueUnit: null, optionId: null, options: [],
        },
        {
          key: "manual_url", type: "URL", name: "لینک دفترچه",
          labelFa: "دفترچه", visibleOnDetail: true, unit: null,
          textValue: "https://example.test/manual", numberValue: null, booleanValue: null, dateValue: null,
          valueUnit: null, optionId: null, options: [],
        },
      ],
    });

    expect(attributes.some((item) => item.label === "وزن عملیاتی")).toBe(true);
    expect(attributes.some((item) => /سریال|فروشنده|تلفن|موقعیت|دفترچه/.test(item.label))).toBe(false);
  });
});
