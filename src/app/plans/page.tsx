import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isAdmin } from "@/lib/authorization";
import { SUBSCRIPTION_CHECKOUT_ENABLED } from "@/lib/subscription-billing-readiness";
import DashboardNav from "@/components/dashboard/DashboardNav";
import PlansPageClient from "./PlansPageClient";

export const dynamic = "force-dynamic";

export default async function PlansPage() {
  const user = await getCurrentUser();
  const quotaExempt = user ? await isAdmin(user.id) : false;
  const [plans, settings, subscription] = await Promise.all([
    db.subscriptionPlan.findMany({
      where: { active: true, currency: "IRT" },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        code: true,
        nameFa: true,
        description: true,
        priceMonthly: true,
        priceYearly: true,
        currency: true,
        featuredCredits: true,
        monthlyOrdinaryListings: true,
        maxListings: true,
        maxImages: true,
        featuresJson: true,
        popular: true,
      },
    }),
    db.siteSettings.findUnique({
      where: { id: "main" },
      select: { zarinpalEnabled: true, zarinpalMerchantIdEncrypted: true },
    }),
    user ? db.premiumSubscription.findUnique({
      where: { userId: user.id },
      select: { plan: true, status: true, expiresAt: true },
    }) : Promise.resolve(null),
  ]);

  const subscriptionActive = Boolean(
    subscription?.status === "ACTIVE" &&
    (!subscription.expiresAt || subscription.expiresAt.getTime() > Date.now()),
  );

  return (
    <>
      <DashboardNav />
      <PlansPageClient
        plans={plans.map((plan) => ({
          ...plan,
          priceMonthly: plan.priceMonthly.toString(),
          priceYearly: plan.priceYearly?.toString() ?? null,
          currency: plan.currency,
        }))}
        authenticated={Boolean(user)}
        checkoutEnabled={SUBSCRIPTION_CHECKOUT_ENABLED}
        zarinpalAvailable={settings?.zarinpalEnabled === true && Boolean(settings.zarinpalMerchantIdEncrypted)}
        activePlanCode={quotaExempt ? "ADMIN" : subscriptionActive ? subscription!.plan : "BASIC"}
        quotaExempt={quotaExempt}
        subscriptionExpiresAt={subscriptionActive && !quotaExempt ? subscription!.expiresAt?.toISOString() ?? null : null}
      />
    </>
  );
}
