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
    return parsed.filter((entry): entry is DynamicFeature =>
      !!entry && typeof entry === "object" &&
      typeof (entry as any).key === "string" &&
      typeof (entry as any).labelFa === "string" &&
      ["BOOLEAN", "INTEGER", "TEXT"].includes((entry as any).type) &&
      ["boolean", "number", "string"].includes(typeof (entry as any).value),
    );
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
      (subscription.expiresAt && subscription.expiresAt.getTime() <= now.getTime())) {
    return EMPTY;
  }

  const catalogPlan = await db.subscriptionPlan.findUnique({
    where: { code: subscription.plan },
  });
  const plan = catalogPlan;
  const legacy = subscription;

  return {
    active: true,
    planCode: subscription.plan,
    maxListings: plan?.maxListings ?? 0,
    maxImages: plan?.maxImages ?? 0,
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
