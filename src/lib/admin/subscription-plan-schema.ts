export function isSubscriptionPlanSchemaUnavailable(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const value = error as {
    code?: unknown;
    message?: unknown;
    meta?: { code?: unknown; column?: unknown; modelName?: unknown; table?: unknown };
  };
  const code = typeof value.code === "string" ? value.code : value.meta?.code;
  if (code !== "P2021" && code !== "P2022" && code !== "42703") return false;
  const context = [
    value.message,
    value.meta?.column,
    value.meta?.modelName,
    value.meta?.table,
  ].filter((part): part is string => typeof part === "string").join(" ");
  return /SubscriptionPlan|monthlyOrdinaryListings/i.test(context);
}

export const SUBSCRIPTION_PLAN_SCHEMA_UNAVAILABLE_MESSAGE =
  "ساختار اشتراک‌ها در پایگاه داده هنوز به‌روزرسانی نشده است؛ پس از تکمیل مهاجرت Preview دوباره تلاش کنید.";
