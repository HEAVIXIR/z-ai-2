export type AuctionInviteCandidate = {
  userId: string;
  name: string;
  companyId: string | null;
  companyName: string | null;
  score: number;
  reasons: string[];
  sources: string[];
};

type ListingMatchContext = {
  categoryId: string;
  brandId?: string | null;
  modelId?: string | null;
  province?: string | null;
  city?: string | null;
  attributeValues?: Array<{ attributeId: string; textValue?: string | null; numberValue?: number | null; booleanValue?: boolean | null; optionId?: string | null }>;
};

type RequestCandidate = {
  user: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    companyId: string | null;
    company?: { id: string; name: string } | null;
  } | null;
  categoryId: string | null;
  brandId: string | null;
  modelId: string | null;
  province: string | null;
  city: string | null;
  attributeValues?: Array<{ attributeId: string; textValue?: string | null; numberValue?: number | null; booleanValue?: boolean | null; optionId?: string | null }>;
};

type DealerCandidate = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  companyId: string | null;
  company?: { id: string; name: string } | null;
};

function displayName(user: { firstName: string | null; lastName: string | null }): string {
  return [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || "کاربر HEAVIX";
}

export function rankAuctionInviteCandidates(input: {
  listing: ListingMatchContext;
  descendantCategoryIds: string[];
  requests: RequestCandidate[];
  dealers: DealerCandidate[];
}): AuctionInviteCandidate[] {
  const categoryIds = new Set([input.listing.categoryId, ...input.descendantCategoryIds]);
  const candidates = new Map<string, AuctionInviteCandidate>();

  for (const request of input.requests) {
    const user = request.user;
    if (!user) continue;
    const reasons: string[] = ["درخواست خرید فعال در ۹۰ روز اخیر"];
    let score = 20;
    if (request.categoryId && categoryIds.has(request.categoryId)) {
      score += request.categoryId === input.listing.categoryId ? 45 : 35;
      reasons.push("تطبیق دسته‌بندی");
    }
    if (request.brandId && input.listing.brandId && request.brandId === input.listing.brandId) {
      score += 25;
      reasons.push("تطبیق برند");
    }
    if (request.modelId && input.listing.modelId && request.modelId === input.listing.modelId) {
      score += 20;
      reasons.push("تطبیق مدل");
    }
    if (request.city && input.listing.city && request.city === input.listing.city) {
      score += 8;
      reasons.push("تطبیق شهر");
    } else if (request.province && input.listing.province && request.province === input.listing.province) {
      score += 5;
      reasons.push("تطبیق استان");
    }
    const listingAttributes = new Map((input.listing.attributeValues ?? []).map((value) => [
      value.attributeId,
      String(value.optionId ?? value.textValue ?? value.numberValue ?? value.booleanValue ?? ""),
    ]));
    const matchingAttributes = (request.attributeValues ?? []).filter((value) => {
      const listingValue = listingAttributes.get(value.attributeId);
      const requestValue = String(value.optionId ?? value.textValue ?? value.numberValue ?? value.booleanValue ?? "");
      return Boolean(listingValue) && listingValue === requestValue;
    }).length;
    if (matchingAttributes > 0) {
      score += Math.min(25, matchingAttributes * 5);
      reasons.push("تطبیق " + matchingAttributes + " مشخصه فنی");
    }

    const existing = candidates.get(user.id);
    if (existing) {
      existing.score = Math.max(existing.score, score);
      existing.sources = Array.from(new Set([...existing.sources, "BUY_REQUEST"]));
      existing.reasons = Array.from(new Set([...existing.reasons, ...reasons]));
    } else {
      candidates.set(user.id, {
        userId: user.id,
        name: displayName(user),
        companyId: user.companyId,
        companyName: user.company?.name ?? null,
        score,
        reasons,
        sources: ["BUY_REQUEST"],
      });
    }
  }

  for (const dealer of input.dealers) {
    const existing = candidates.get(dealer.id);
    if (existing) {
      existing.score = Math.max(existing.score, 70);
      existing.sources = Array.from(new Set([...existing.sources, "VERIFIED_DEALER"]));
      existing.reasons = Array.from(new Set([...existing.reasons, "دیلر تأییدشده با عضویت فعال شرکت"]));
    } else {
      candidates.set(dealer.id, {
        userId: dealer.id,
        name: displayName(dealer),
        companyId: dealer.companyId,
        companyName: dealer.company?.name ?? null,
        score: 70,
        reasons: ["دیلر تأییدشده با عضویت فعال شرکت"],
        sources: ["VERIFIED_DEALER"],
      });
    }
  }

  return Array.from(candidates.values())
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "fa"))
    .slice(0, 100);
}

export function getDescendantCategoryIds(
  rootId: string,
  rows: Array<{ id: string; parentId: string | null }>,
): string[] {
  const children = new Map<string, string[]>();
  for (const row of rows) {
    if (!row.parentId) continue;
    const list = children.get(row.parentId) ?? [];
    list.push(row.id);
    children.set(row.parentId, list);
  }
  const found: string[] = [];
  const visited = new Set<string>([rootId]);
  const queue = [rootId];
  while (queue.length) {
    const current = queue.shift()!;
    for (const child of children.get(current) ?? []) {
      if (visited.has(child)) continue;
      visited.add(child);
      found.push(child);
      queue.push(child);
    }
  }
  return found;
}
