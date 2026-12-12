export type PrivateAuctionTechnicalAttributeInput = {
  key: string | null;
  type: string;
  name: string;
  labelFa: string | null;
  visibleOnDetail: boolean;
  unit: string | null;
  textValue: string | null;
  numberValue: number | null;
  booleanValue: boolean | null;
  dateValue: Date | null;
  valueUnit: string | null;
  optionId: string | null;
  options: Array<{ id: string; value: string; label: string | null }>;
};

export type PrivateAuctionTechnicalAttribute = {
  label: string;
  value: string;
  unit: string | null;
};

const SAFE_ATTRIBUTE_TYPES = new Set([
  "TEXT", "INTEGER", "DECIMAL", "BOOLEAN", "SELECT", "MULTI_SELECT",
  "RANGE", "YEAR", "DATE", "DATETIME", "CURRENCY", "UNIT", "COLOR",
  "SIZE", "WEIGHT",
]);

const SENSITIVE_ATTRIBUTE_PATTERN =
  /(serial|vin|chassis|engine[_\s-]*number|plate|registration|owner|seller|phone|mobile|email|address|location|شناسه|سریال|شاسی|شماره.*موتور|پلاک|مالک|فروشنده|تلفن|موبایل|ایمیل|آدرس|موقعیت)/i;
const SENSITIVE_VALUE_PATTERN =
  /(https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?\d[\d\s()-]{8,}\d))/i;

function formatAttributeValue(input: PrivateAuctionTechnicalAttributeInput): string | null {
  if (input.optionId) {
    const option = input.options.find((item) => item.id === input.optionId);
    if (option) return option.label?.trim() || option.value.trim() || null;
  }
  if (input.textValue?.trim()) return input.textValue.trim();
  if (input.numberValue !== null) return String(input.numberValue);
  if (input.booleanValue !== null) return input.booleanValue ? "بله" : "خیر";
  if (input.dateValue) return input.dateValue.toISOString().slice(0, 10);
  return null;
}

/**
 * Private-auction technical data is an explicit allowlist. Identity, location,
 * media, free-form descriptions, URLs, files and identifying machine numbers
 * are intentionally excluded before the response reaches an invitee or seller.
 */
export function buildPrivateTechnicalAttributes(input: {
  categoryName?: string | null;
  brandName?: string | null;
  modelName?: string | null;
  year?: number | null;
  workingHours?: number | null;
  condition?: string | null;
  attributeValues?: PrivateAuctionTechnicalAttributeInput[];
}): PrivateAuctionTechnicalAttribute[] {
  const output: PrivateAuctionTechnicalAttribute[] = [];
  const add = (label: string, value: string | number | null | undefined) => {
    if (value === null || value === undefined || String(value).trim() === "") return;
    output.push({ label, value: String(value), unit: null });
  };

  add("دسته‌بندی", input.categoryName);
  add("برند", input.brandName);
  add("مدل", input.modelName);
  add("سال ساخت", input.year);
  add("کارکرد", input.workingHours === null || input.workingHours === undefined ? null : `${input.workingHours} ساعت`);
  add("وضعیت دستگاه", input.condition);

  for (const item of input.attributeValues ?? []) {
    const identity = `${item.key ?? ""} ${item.name} ${item.labelFa ?? ""}`;
    if (!item.visibleOnDetail || !SAFE_ATTRIBUTE_TYPES.has(item.type) || SENSITIVE_ATTRIBUTE_PATTERN.test(identity)) {
      continue;
    }
    const value = formatAttributeValue(item);
    const label = item.labelFa?.trim() || item.name.trim();
    if (!value || !label || SENSITIVE_ATTRIBUTE_PATTERN.test(label) || SENSITIVE_VALUE_PATTERN.test(value)) continue;
    output.push({
      label,
      value,
      unit: item.valueUnit?.trim() || item.unit?.trim() || null,
    });
  }

  return output;
}

export type PrivateAuctionOffer = {
  amount: string;
  createdAt: string;
};

export type PrivateAuctionDto = {
  reference: string;
  expiresAt: string;
  sellerExpectedPrice: string | null;
  technicalAttributes: PrivateAuctionTechnicalAttribute[];
  status: string;
  canBid?: boolean;
  ownOffer?: PrivateAuctionOffer | null;
  rankedOffers?: Array<{ rank: number; amount: string; createdAt: string }>;
  canSellerDecide?: boolean;
  sellerDecision?: string;
};

export function buildPrivateAuctionDto(input: {
  reference: string;
  expiresAt: Date;
  sellerExpectedPrice: bigint | null;
  technicalAttributes: PrivateAuctionTechnicalAttribute[];
  status: string;
  viewerMode: "INVITEE" | "SELLER" | "ADMIN";
  canBid?: boolean;
  ownOffer?: { amount: bigint; createdAt: Date } | null;
  rankedOffers?: Array<{ amount: bigint; createdAt: Date }>;
  canSellerDecide?: boolean;
  sellerDecision?: string;
}): PrivateAuctionDto {
  const common: PrivateAuctionDto = {
    reference: input.reference,
    expiresAt: input.expiresAt.toISOString(),
    sellerExpectedPrice: input.sellerExpectedPrice?.toString() ?? null,
    technicalAttributes: input.technicalAttributes,
    status: input.status,
  };

  if (input.viewerMode === "INVITEE") {
    return {
      ...common,
      canBid: Boolean(input.canBid),
      ownOffer: input.ownOffer
        ? {
            amount: input.ownOffer.amount.toString(),
            createdAt: input.ownOffer.createdAt.toISOString(),
          }
        : null,
    };
  }

  if (input.viewerMode === "SELLER") {
    return {
      ...common,
      rankedOffers: (input.rankedOffers ?? []).map((offer, index) => ({
        rank: index + 1,
        amount: offer.amount.toString(),
        createdAt: offer.createdAt.toISOString(),
      })),
      canSellerDecide: Boolean(input.canSellerDecide),
      sellerDecision: input.sellerDecision ?? "PENDING",
    };
  }

  return common;
}
