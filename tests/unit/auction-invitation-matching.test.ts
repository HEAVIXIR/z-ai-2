import { describe, expect, it } from "vitest";
import {
  getDescendantCategoryIds,
  rankAuctionInviteCandidates,
} from "@/lib/auction-invitation-matching";

describe("private auction invitation audience", () => {
  it("finds descendants without looping on malformed category cycles", () => {
    expect(getDescendantCategoryIds("root", [
      { id: "root", parentId: null },
      { id: "child", parentId: "root" },
      { id: "leaf", parentId: "child" },
      { id: "root", parentId: "leaf" },
    ])).toEqual(["child", "leaf"]);
  });

  it("ranks relevant active demand and merges verified dealers without duplicates", () => {
    const candidates = rankAuctionInviteCandidates({
      listing: {
        categoryId: "excavators",
        brandId: "brand-1",
        modelId: "model-1",
        province: "تهران",
        city: "تهران",
        attributeValues: [{ attributeId: "capacity", numberValue: 20 }],
      },
      descendantCategoryIds: ["mini-excavators"],
      requests: [
        {
          categoryId: "mini-excavators",
          brandId: "brand-1",
          modelId: "model-1",
          province: "تهران",
          city: "تهران",
          attributeValues: [{ attributeId: "capacity", numberValue: 20 }],
          user: {
            id: "buyer-1",
            firstName: "علی",
            lastName: "رضایی",
            companyId: "company-1",
            company: { id: "company-1", name: "شرکت الف" },
          },
        },
      ],
      dealers: [
        {
          id: "buyer-1",
          firstName: "علی",
          lastName: "رضایی",
          companyId: "company-1",
          company: { id: "company-1", name: "شرکت الف" },
        },
        {
          id: "dealer-2",
          firstName: "مینا",
          lastName: "احمدی",
          companyId: "company-2",
          company: { id: "company-2", name: "شرکت ب" },
        },
      ],
    });

    expect(candidates).toHaveLength(2);
    expect(candidates[0].userId).toBe("buyer-1");
    expect(candidates[0].sources).toEqual(["BUY_REQUEST", "VERIFIED_DEALER"]);
    expect(candidates[0].reasons).toContain("تطبیق برند");
    expect(candidates[0].reasons).toContain("تطبیق 1 مشخصه فنی");
    expect(candidates[1].userId).toBe("dealer-2");
    expect(candidates[1].sources).toEqual(["VERIFIED_DEALER"]);
  });

  it("does not invent candidates for requests without an active user relation", () => {
    const candidates = rankAuctionInviteCandidates({
      listing: { categoryId: "root" },
      descendantCategoryIds: [],
      requests: [{ categoryId: "root", brandId: null, modelId: null, province: null, city: null, user: null }],
      dealers: [],
    });
    expect(candidates).toEqual([]);
  });
});
