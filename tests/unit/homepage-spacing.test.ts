import { describe, expect, it } from "vitest";
import {
  getHomepageGlobalSpacingStyle,
  getHomepageSectionSpacingStyle,
  HOMEPAGE_GLOBAL_SPACING_KEYS,
  isValidHomepageGlobalSpacingPayload,
  isValidHomepageSpacing,
} from "@/lib/homepage-spacing";

describe("ADR-013 responsive homepage spacing", () => {
  it("accepts only finite quarter-rem values from 0 through 16", () => {
    for (const value of [0, 0.25, 1.5, 16]) expect(isValidHomepageSpacing(value)).toBe(true);
    for (const value of [-0.25, 1.3, 16.25, Number.NaN, Number.POSITIVE_INFINITY, "1.5", ""]) {
      expect(isValidHomepageSpacing(value)).toBe(false);
    }
  });

  it("requires a complete global replacement with all six explicit keys", () => {
    const complete = Object.fromEntries(HOMEPAGE_GLOBAL_SPACING_KEYS.map((key) => [key, null]));
    expect(isValidHomepageGlobalSpacingPayload(complete)).toBe(true);
    const missing = { ...complete };
    delete (missing as Record<string, unknown>).homepageSectionPaddingTopMobile;
    expect(isValidHomepageGlobalSpacingPayload(missing)).toBe(false);
    expect(isValidHomepageGlobalSpacingPayload({ ...complete, homepageSectionPaddingTopMobile: 1.3 })).toBe(false);
  });

  it("emits only exact-breakpoint numeric section overrides and preserves null as no override", () => {
    const style = getHomepageSectionSpacingStyle({
      design: {
        paddingTop: "24px",
        paddingBottom: "",
        spacing: {
          desktop: { paddingTop: 2, paddingBottom: null },
          tablet: { paddingTop: 1.5 },
          mobile: { paddingBottom: 0.25 },
        },
        unknownDesignKey: { keep: true },
      },
      unknownRootKey: "keep",
    });
    expect(style["--hp-section-desktop-padding-top"]).toBe("2rem");
    expect(style["--hp-section-tablet-padding-top"]).toBe("1.5rem");
    expect(style["--hp-section-mobile-padding-bottom"]).toBe("0.25rem");
    expect(style["--hp-section-legacy-padding-top"]).toBe("24px");
    expect(style["--hp-section-desktop-padding-bottom"]).toBeUndefined();
  });

  it("rejects unsafe legacy lengths and invalid nested numeric values", () => {
    const style = getHomepageSectionSpacingStyle({
      design: {
        paddingTop: "url(javascript:alert(1))",
        spacing: { desktop: { paddingTop: 1.3, paddingBottom: 20 } },
      },
    });
    expect(style).toEqual({});
  });

  it("emits independent global values without vertical breakpoint inheritance", () => {
    const style = getHomepageGlobalSpacingStyle({
      homepageSectionPaddingTopDesktop: 2,
      homepageSectionPaddingBottomDesktop: null,
      homepageSectionPaddingTopTablet: 1,
      homepageSectionPaddingBottomTablet: null,
      homepageSectionPaddingTopMobile: 0,
      homepageSectionPaddingBottomMobile: 0.5,
    });
    expect(style["--hp-global-desktop-padding-top"]).toBe("2rem");
    expect(style["--hp-global-tablet-padding-top"]).toBe("1rem");
    expect(style["--hp-global-mobile-padding-top"]).toBe("0rem");
    expect(style["--hp-global-desktop-padding-bottom"]).toBeUndefined();
  });
});
