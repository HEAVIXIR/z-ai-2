/**
 * Add a calendar billing period in UTC, clamping month-end dates instead of
 * drifting (e.g. Jan 31 -> Feb 28/29). This keeps monthly subscriptions aligned
 * to calendar months and annual subscriptions aligned to calendar years.
 */
export function addSubscriptionPeriod(
  start: Date,
  period: "MONTHLY" | "YEARLY",
  anchorDay = start.getUTCDate(),
): Date {
  const result = new Date(start);
  const month = result.getUTCMonth();
  const year = result.getUTCFullYear();
  const targetMonth = period === "MONTHLY" ? month + 1 : month;
  const targetYear = period === "YEARLY"
    ? year + 1
    : year + Math.floor(targetMonth / 12);
  const normalizedMonth = ((targetMonth % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
  result.setUTCFullYear(targetYear, normalizedMonth, Math.min(Math.max(1, anchorDay), lastDay));
  return result;
}
