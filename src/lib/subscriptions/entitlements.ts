import { db } from "@/lib/db";

export type DynamicFeature = {
  key: string;
  labelFa: string;
  labelEn?: string | null;
  type: "BOOLEAN" | "INTEGER" | "TEXT";
  value: boolean | number | string;
  description?: string | null;
  unit?: string | null;
};

export type SubscriptionEntitlements = {
  active: boolean;
  planCode: string;
  maxListings: number;
  maxImages: number;
  featuredCredits: number;
  analyticsAccess: boolean;
  aiAssistantAccess: boolean;
  priorityLeads: boolean;
  companyPage: boolean;
  verifiedBadge: boolean;
  supportLevel: string | null;
  features: DynamicFeature[];
};

const EMPTY: SubscriptionEntitlements = {
  active: false,
  planCode: "NONE",
  maxListings: 0,
  maxImages: 0,
  featuredCredits: 0,
  analyticsAccess: false,
  aiAssistantAccess: false,
  priorityLeads: false,
  companyPage: false,
  verifiedBadge: false,
  supportLevel: null,
  features: [],
};

function parseFeatures(raw: string | null | undefined): DynamicFeature[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const valid: DynamicFeature[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
      const feature = entry as Record<string, unknown>;
      if (typeof feature.key !== "string" || !/^[a-z][a-z0-9_.-]{1,63}$/.test(feature.key) || seen.has(feature.key)) continue;
      if (typeof feature.labelFa !== "string" || !feature.labelFa.trim() || feature.labelFa.length > 120) continue;
      if (feature.type === "BOOLEAN" && typeof feature.value === "boolean") {
      } else if (feature.type === "INTEGER" && Number.isSafeInteger(feature.value) && (feature.value as number) >= 0) {
      } else if (feature.type === "TEXT" && typeof feature.value === "string" && feature.value.length <= 500) {
      } else continue;
      if (feature.labelEn !== undefined && feature.labelEn !== null && (typeof feature.labelEn !== "string" || feature.labelEn.length > 120)) continue;
      if (feature.description !== undefined && feature.description !== null && (typeof feature.description !== "string" || feature.description.length > 500)) continue;
      if (feature.unit !== undefined && feature.unit !== null && (typeof feature.unit !== "string" || feature.unit.length > 24)) continue;
      seen.add(feature.key);
      valid.push(feature as unknown as DynamicFeature);
    }
    return valid;
  } catch {
    return [];
  }
}

/**
 * Resolves current entitlements on the server from the active user subscription.
 * The SubscriptionPlan catalog is authoritative when available; legacy
 * PremiumSubscription flags are retained as a compatibility fallback.
 */
export async function resolveSubscriptionEntitlements(
  userId: string,
  now: Date = new Date(),
): Promise<SubscriptionEntitlements> {
  if (!userId) return EMPTY;
  const subscription = await db.premiumSubscription.findUnique({ where: { userId } });
  if (!subscription || subscription.status !== "ACTIVE" ||
      subscription.startedAt.getTime() > now.getTime() ||
      (subscription.expiresAt && subscription.expiresAt.getTime() <= now.getTime())) {
    return EMPTY;
  }

  const catalogPlan = await db.subscriptionPlan.findUnique({
    where: { code: subscription.plan },
  });
  const plan = catalogPlan;
  const legacy = subscription;
  const legacyQuota: Record<string, { maxListings: number; maxImages: number }> = {
    BASIC: { maxListings: 4, maxImages: 4 },
    PRO: { maxListings: 10, maxImages: 8 },
    PREMIUM: { maxListings: 20, maxImages: 8 },
  };
  const fallbackQuota = legacyQuota[subscription.plan] ?? { maxListings: 0, maxImages: 0 };

  return {
    active: true,
    planCode: subscription.plan,
    maxListings: plan?.maxListings ?? fallbackQuota.maxListings,
    maxImages: plan?.maxImages ?? fallbackQuota.maxImages,
    featuredCredits: plan?.featuredCredits ?? legacy.featuredCredits,
    analyticsAccess: plan?.analyticsAccess ?? legacy.analyticsAccess,
    aiAssistantAccess: plan?.aiAssistantAccess ?? legacy.aiAssistantAccess,
    priorityLeads: plan?.priorityLeads ?? legacy.priorityLeads,
    companyPage: plan?.companyPage ?? legacy.companyPage,
    verifiedBadge: plan?.verifiedBadge ?? false,
    supportLevel: plan?.supportLevel ?? null,
    features: parseFeatures(plan?.featuresJson),
  };
}

export function hasSubscriptionFeature(
  entitlements: SubscriptionEntitlements,
  key: string,
): boolean | number | string | undefined {
  return entitlements.features.find((feature) => feature.key === key)?.value;
}

/** Server-side check for a boolean capability on the currently active plan. */
export async function hasActiveSubscriptionEntitlement(
  userId: string,
  key: "analyticsAccess" | "aiAssistantAccess" | "priorityLeads" | "companyPage" | "verifiedBadge",
): Promise<boolean> {
  const entitlements = await resolveSubscriptionEntitlements(userId);
  return entitlements.active && entitlements[key] === true;
}
