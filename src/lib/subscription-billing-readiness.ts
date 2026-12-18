/**
 * Server-owned release gate for paid subscription checkout.
 * Preview/local/staging remain usable for testing, where the payment adapter
 * is MOCK-only. Production checkout requires a separate explicit release flag.
 * Never enable it from a public request parameter.
 */
const productionCheckoutExplicitlyEnabled =
  process.env.HEAVIX_SUBSCRIPTION_CHECKOUT_PRODUCTION === "true";

export const SUBSCRIPTION_CHECKOUT_ENABLED =
  process.env.HEAVIX_ENV !== "production" || productionCheckoutExplicitlyEnabled;

export const SUBSCRIPTION_CHECKOUT_DISABLED_MESSAGE =
  "خرید اشتراک پولی در محیط Production تا تأیید و مجوز مستقل عرضه غیرفعال است؛ محیط Preview فقط برای آزمایش Sandbox در دسترس است.";
