/**
 * Paid subscription checkout remains closed until the currency, immutable
 * purchase snapshot, and settlement/activation contract are fully verified.
 * Keep this server-owned constant false by default; never enable via a public
 * request parameter or an unreviewed environment variable.
 */
export const SUBSCRIPTION_CHECKOUT_ENABLED = false;

export const SUBSCRIPTION_CHECKOUT_DISABLED_MESSAGE =
  "خرید آنلاین اشتراک تا نهایی‌شدن واحد پول و ثبت قطعی مشخصات خرید موقتاً غیرفعال است. ثبت آگهی پایه رایگان همچنان در دسترس خواهد بود.";
