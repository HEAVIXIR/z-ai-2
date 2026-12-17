/** Persian digit conversion + formatting helpers (HEAVIX). */

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

export function toFa(value: number | string | null | undefined): string {
  if (value === null || value === undefined) return "";
  return String(value).replace(/\d/g, (d) => FA_DIGITS[Number(d)] ?? d);
}

export function toEnDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

/** Format an integer input with Persian digits and locale thousands separators. */
export function formatFaInteger(value: string | number | bigint | null | undefined): string {
  if (value === null || value === undefined) return "";
  const digits = toEnDigits(String(value)).replace(/[^0-9]/g, "");
  if (!digits) return "";
  try {
    return BigInt(digits).toLocaleString("fa-IR");
  } catch {
    return "";
  }
}

const PERSIAN_ONES = ["", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه"];
const PERSIAN_TEENS = ["ده", "یازده", "دوازده", "سیزده", "چهارده", "پانزده", "شانزده", "هفده", "هجده", "نوزده"];
const PERSIAN_TENS = ["", "", "بیست", "سی", "چهل", "پنجاه", "شصت", "هفتاد", "هشتاد", "نود"];
const PERSIAN_HUNDREDS = ["", "صد", "دویست", "سیصد", "چهارصد", "پانصد", "ششصد", "هفتصد", "هشتصد", "نهصد"];
const PERSIAN_GROUPS = ["", "هزار", "میلیون", "میلیارد", "تریلیون", "کوادریلیون", "کوینتیلیون"];

function underThousandInPersian(value: number): string {
  const parts: string[] = [];
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  if (hundreds) parts.push(PERSIAN_HUNDREDS[hundreds]);
  if (rest >= 10 && rest < 20) {
    parts.push(PERSIAN_TEENS[rest - 10]);
  } else {
    const tens = Math.floor(rest / 10);
    const ones = rest % 10;
    if (tens) parts.push(PERSIAN_TENS[tens]);
    if (ones) parts.push(PERSIAN_ONES[ones]);
  }
  return parts.join(" و ");
}

/** Human-readable Persian amount for a Toman input; supports values through 10^18-1. */
export function formatTomanWords(value: string | number | bigint | null | undefined): string {
  if (value === null || value === undefined) return "";
  const digits = toEnDigits(String(value)).replace(/[^0-9]/g, "");
  if (!digits) return "";
  let amount: bigint;
  try {
    amount = BigInt(digits);
  } catch {
    return "";
  }
  if (amount === 0n) return "صفر تومان";
  if (amount >= 1_000_000_000_000_000_000n) return "";
  const groups: number[] = [];
  while (amount > 0n) {
    groups.push(Number(amount % 1000n));
    amount /= 1000n;
  }
  const parts: string[] = [];
  for (let index = groups.length - 1; index >= 0; index--) {
    const group = groups[index];
    if (!group) continue;
    const words = underThousandInPersian(group);
    const scale = PERSIAN_GROUPS[index];
    if (index === 1 && group === 1) parts.push(scale);
    else parts.push(scale ? `${words} ${scale}` : words);
  }
  return `${parts.join(" و ")} تومان`;
}

/** Compact Toman price — e.g. 8,500,000,000 → "۸٫۵ میلیارد تومان" */
export function formatCompactPrice(price: number | bigint | null | undefined): string {
  if (price === null || price === undefined) return "";
  const n = typeof price === "bigint" ? Number(price) : price;
  if (!isFinite(n)) return "";
  if (n >= 1_000_000_000) {
    const v = n / 1_000_000_000;
    return `${toFa(v.toFixed(v % 1 === 0 ? 0 : 1))} میلیارد تومان`;
  }
  if (n >= 1_000_000) {
    const v = n / 1_000_000;
    return `${toFa(v.toFixed(v % 1 === 0 ? 0 : 1))} میلیون تومان`;
  }
  return `${n.toLocaleString("fa-IR")} تومان`;
}

/** Full Toman price with thousands separators — e.g. "۸٬۵۰۰٬۰۰۰٬۰۰۰ تومان" */
export function formatFullPrice(price: number | bigint | null | undefined): string {
  if (price === null || price === undefined) return "";
  if (typeof price === "number" && !Number.isFinite(price)) return "";
  return `${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 }).format(price)} تومان`;
}

export function timeAgo(date: string | Date | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  const diff = Date.now() - d.getTime();
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return "لحظاتی پیش";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${toFa(min)} دقیقه پیش`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${toFa(hr)} ساعت پیش`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${toFa(day)} روز پیش`;
  const month = Math.floor(day / 30);
  if (month < 12) return `${toFa(month)} ماه پیش`;
  const year = Math.floor(month / 12);
  return `${toFa(year)} سال پیش`;
}

/** Jalali (Persian) date — uses native Intl with fa-IR locale */
export function faDate(date: string | Date | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("fa-IR");
}

export const PRICE_TYPE_LABELS: Record<string, string> = {
  NEGOTIABLE: "توافقی",
  FIXED: "مقطوع",
  CALL_FOR_PRICE: "تماس بگیرید",
  AUCTION: "مزایده",
};

/**
 * Format a listing's public price using its declared price type.
 * A sentinel amount of 1 Toman is treated as an unset price, not a real quote.
 */
export function formatListingPrice(
  price: number | bigint | null | undefined,
  priceType: string,
): string {
  if (priceType !== "FIXED") {
    return PRICE_TYPE_LABELS[priceType] ?? "تماس بگیرید";
  }
  if (price === null || price === undefined) return "تماس بگیرید";
  const amount = typeof price === "bigint" ? Number(price) : price;
  if (!Number.isFinite(amount) || amount <= 1) return "تماس بگیرید";
  return formatFullPrice(price);
}

export const CONDITION_LABELS: Record<string, string> = {
  NEW: "نو",
  USED: "کارکرده",
  REFURBISHED: "بازسازی‌شده",
  FOR_PARTS: "قطعات",
};

export const LISTING_TYPE_LABELS: Record<string, string> = {
  SALE: "فروش",
  RENT: "اجاره",
  SALE_AND_RENT: "فروش و اجاره",
};

/* ── HEAVIX Verified trust score (IronClad Assurance style) ──
   Computes a 0-100 inspection score from listing completeness,
   returns a level + label + Persian score. */
export type TrustLevel = "verified" | "good" | "basic";

export function computeTrustScore(l: {
  description?: string | null;
  price?: bigint | number | null;
  year?: number | null;
  workingHours?: number | null;
  condition?: string | null;
  province?: string | null;
  city?: string | null;
}): { score: number; level: TrustLevel; label: string; fa: string } {
  let s = 30; // base
  if (l.description && l.description.length > 60) s += 15;
  if (l.description && l.description.length > 200) s += 5;
  if (l.price != null) s += 15;
  if (l.year) s += 10;
  if (l.workingHours != null) s += 10;
  if (l.condition) s += 5;
  if (l.city && l.province) s += 5;
  if (s > 100) s = 100;
  const level: TrustLevel = s >= 85 ? "verified" : s >= 65 ? "good" : "basic";
  const label =
    level === "verified"
      ? "HEAVIX VERIFIED"
      : level === "good"
        ? "تأییدشده"
        : "اطلاعات پایه";
  return { score: s, level, label, fa: toFa(s) };
}
