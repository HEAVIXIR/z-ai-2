/** Currency boundary helpers. Marketplace values are stored in Toman (IRT); bank gateways settle in Rial (IRR). */
export function toGatewayRialAmount(amount: number, currency: "IRR" | "IRT" = "IRR"): number {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error("مبلغ پرداخت نامعتبر است.");
  }
  const rialAmount = currency === "IRT" ? amount * 10 : amount;
  if (!Number.isSafeInteger(rialAmount)) {
    throw new Error("مبلغ پس از تبدیل به ریال از محدوده مجاز درگاه خارج است.");
  }
  return rialAmount;
}
