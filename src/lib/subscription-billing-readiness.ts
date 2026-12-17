/**
 * Server-owned release gate for paid subscription checkout.
 * The current release has server-priced plan selection, persisted payment
 * intent details, provider verification, and transactional entitlement
 * activation. Keep all online and manual paths behind this same gate.
 * Never enable it from a public request parameter.
 */
export const SUBSCRIPTION_CHECKOUT_ENABLED = false;

export const SUBSCRIPTION_CHECKOUT_DISABLED_MESSAGE =
  "خرید آنلاین اشتراک تا نهایی‌شدن واحد پول و ثبت قطعی مشخصات خرید موقتاً غیرفعال است. ثبت آگهی پایه رایگان همچنان در دسترس خواهد بود.";
