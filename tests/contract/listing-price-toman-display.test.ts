import { describe, expect, it } from "vitest";
import {
  formatFaInteger,
  formatFullPrice,
  formatListingPrice,
  formatTomanWords,
} from "@/lib/format";

describe("HEAVIX Toman display contract", () => {
  it("groups price input digits in Persian locale", () => {
    expect(formatFaInteger("1000")).toBe("۱٬۰۰۰");
    expect(formatFaInteger("100000")).toBe("۱۰۰٬۰۰۰");
  });

  it("formats full prices with an explicit Toman unit", () => {
    expect(formatFullPrice(1_000n)).toBe("۱٬۰۰۰ تومان");
    expect(formatListingPrice(1_234_567n, "FIXED")).toBe("۱٬۲۳۴٬۵۶۷ تومان");
  });

  it("renders the live Persian amount words requested below the listing price field", () => {
    expect(formatTomanWords("1000")).toBe("هزار تومان");
    expect(formatTomanWords("10000")).toBe("ده هزار تومان");
    expect(formatTomanWords("101000")).toBe("صد و یک هزار تومان");
    expect(formatTomanWords("1234567")).toBe("یک میلیون و دویست و سی و چهار هزار و پانصد و شصت و هفت تومان");
    expect(formatTomanWords("0")).toBe("صفر تومان");
  });

  it("preserves non-fixed price labels", () => {
    expect(formatListingPrice(null, "NEGOTIABLE")).toBe("توافقی");
    expect(formatListingPrice(null, "CALL_FOR_PRICE")).toBe("تماس بگیرید");
  });
});
