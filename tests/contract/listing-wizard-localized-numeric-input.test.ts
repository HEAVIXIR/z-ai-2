import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { toEnDigits } from "../../src/lib/format";

describe("listing wizard localized numeric input", () => {
  it("normalizes Persian and Arabic-Indic numerals to ASCII", () => {
    expect(toEnDigits("۱۲۳۴۵۶۷۸۹۰")).toBe("1234567890");
    expect(toEnDigits("١٢٣٤٥٦٧٨٩٠")).toBe("1234567890");
    expect(toEnDigits("Price ۱۲۳")).toBe("Price 123");
  });

  it("uses the same normalized digits for price gating and payload", () => {
    const source = fs.readFileSync("src/app/listings/new/NewListingWizard.tsx", "utf8");
    expect(source).toContain('import { toFa, toEnDigits, formatFaInteger, formatFullPrice, formatTomanWords } from "@/lib/format"');
    expect(source).toContain('const digitsOnly = (value: string | number | null | undefined) => toEnDigits(String(value ?? "")).replace');
    expect(source).toContain("formatTomanWords");
    expect(source).toContain("formatFaInteger");
    expect(source).toContain("priceCursorDigitsRef");
    expect(source).toContain("BigInt(digitsOnly(form.price) || \"0\") > 0n");
    expect(source).toContain("price: form.price ? digitsOnly(form.price) : undefined");
    expect(source).toContain("step6BlockReason");
    expect(source).toContain("حداقل یک تصویر معتبر اضافه کنید");
  });
});
