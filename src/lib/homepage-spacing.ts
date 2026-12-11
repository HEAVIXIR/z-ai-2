export const HOMEPAGE_SPACING_BREAKPOINTS = ["desktop", "tablet", "mobile"] as const;
export const HOMEPAGE_SPACING_SIDES = ["paddingTop", "paddingBottom"] as const;

export type HomepageSpacingBreakpoint = (typeof HOMEPAGE_SPACING_BREAKPOINTS)[number];
export type HomepageSpacingSide = (typeof HOMEPAGE_SPACING_SIDES)[number];
export type HomepageGlobalSpacing = Record<
  `homepageSection${"PaddingTop" | "PaddingBottom"}${"Desktop" | "Tablet" | "Mobile"}`,
  number | null
>;

export const HOMEPAGE_GLOBAL_SPACING_KEYS = [
  "homepageSectionPaddingTopDesktop",
  "homepageSectionPaddingBottomDesktop",
  "homepageSectionPaddingTopTablet",
  "homepageSectionPaddingBottomTablet",
  "homepageSectionPaddingTopMobile",
  "homepageSectionPaddingBottomMobile",
] as const;

export type HomepageGlobalSpacingKey = (typeof HOMEPAGE_GLOBAL_SPACING_KEYS)[number];

export function isValidHomepageSpacing(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 16 &&
    Number.isInteger(value * 4)
  );
}

export function isValidHomepageGlobalSpacingPayload(
  value: unknown,
): value is Record<HomepageGlobalSpacingKey, number | null> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return HOMEPAGE_GLOBAL_SPACING_KEYS.every(
    (key) => Object.prototype.hasOwnProperty.call(record, key) &&
      (record[key] === null || isValidHomepageSpacing(record[key])),
  );
}

function safeLegacyLength(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim();
  if (!normalized) return undefined;
  return /^(0|\d+(?:\.\d+)?(?:px|rem|em|vw|vh|%))$/.test(normalized)
    ? normalized
    : undefined;
}

function readConfig(config: unknown): Record<string, unknown> | null {
  try {
    const parsed = typeof config === "string" ? JSON.parse(config) : config;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed as Record<string, unknown>
      : null;
  } catch {
    return null;
  }
}

function breakpointCssName(value: HomepageSpacingBreakpoint): string {
  return value;
}

function sideCssName(value: HomepageSpacingSide): string {
  return value === "paddingTop" ? "padding-top" : "padding-bottom";
}

/**
 * Converts only validated values to CSS custom properties. CSS resolves
 * precedence per breakpoint: numeric section override → legacy section value
 * → global setting → zero/layout baseline. Unknown config keys are untouched.
 */
export function getHomepageSectionSpacingStyle(config: unknown): Record<string, string> {
  const root = readConfig(config);
  const design = root?.design && typeof root.design === "object" && !Array.isArray(root.design)
    ? root.design as Record<string, unknown>
    : {};
  const spacing = design.spacing && typeof design.spacing === "object" && !Array.isArray(design.spacing)
    ? design.spacing as Record<string, unknown>
    : {};
  const result: Record<string, string> = {};

  for (const breakpoint of HOMEPAGE_SPACING_BREAKPOINTS) {
    const breakpointConfig = spacing[breakpoint] && typeof spacing[breakpoint] === "object" && !Array.isArray(spacing[breakpoint])
      ? spacing[breakpoint] as Record<string, unknown>
      : {};

    for (const side of HOMEPAGE_SPACING_SIDES) {
      const numeric = breakpointConfig[side];
      if (isValidHomepageSpacing(numeric)) {
        result[`--hp-section-${breakpoint}-${sideCssName(side)}`] = `${numeric}rem`;
      }
    }
  }

  for (const side of HOMEPAGE_SPACING_SIDES) {
    const legacy = safeLegacyLength(design[side]);
    if (legacy) result[`--hp-section-legacy-${sideCssName(side)}`] = legacy;
  }

  return result;
}

export function getHomepageGlobalSpacingStyle(
  settings: Partial<Record<HomepageGlobalSpacingKey, unknown>> | null | undefined,
): Record<string, string> {
  if (!settings) return {};
  const result: Record<string, string> = {};
  const pairs: Array<[HomepageGlobalSpacingKey, string]> = [
    ["homepageSectionPaddingTopDesktop", "--hp-global-desktop-padding-top"],
    ["homepageSectionPaddingBottomDesktop", "--hp-global-desktop-padding-bottom"],
    ["homepageSectionPaddingTopTablet", "--hp-global-tablet-padding-top"],
    ["homepageSectionPaddingBottomTablet", "--hp-global-tablet-padding-bottom"],
    ["homepageSectionPaddingTopMobile", "--hp-global-mobile-padding-top"],
    ["homepageSectionPaddingBottomMobile", "--hp-global-mobile-padding-bottom"],
  ];
  for (const [key, cssKey] of pairs) {
    const value = settings[key];
    if (isValidHomepageSpacing(value)) result[cssKey] = `${value}rem`;
  }
  return result;
}
