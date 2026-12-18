import { describe, expect, it } from "vitest";
import { normalizePublicWidgetCollection } from "@/lib/page-renderer-data";
describe("PageRenderer API response envelopes", () => {
  it("normalizes the public listing data array", () => {
    const rows = [{ id: "listing-1" }];
    expect(normalizePublicWidgetCollection({ success: true, count: 1, data: rows })).toEqual(rows);
  });
  it("normalizes nested data items", () => {
    const rows = [{ id: "nested-1" }];
    expect(normalizePublicWidgetCollection({ data: { items: rows } })).toEqual(rows);
  });
  it("normalizes category, brand, article and service envelopes", () => {
    const rows = [{ id: "row-1" }];
    expect(normalizePublicWidgetCollection({ categories: rows })).toEqual(rows);
    expect(normalizePublicWidgetCollection({ brands: rows })).toEqual(rows);
    expect(normalizePublicWidgetCollection({ articles: rows })).toEqual(rows);
    expect(normalizePublicWidgetCollection({ services: rows })).toEqual(rows);
  });
  it("preserves a deliberate empty array", () => {
    expect(normalizePublicWidgetCollection({ brands: [] })).toEqual([]);
  });
  it.each([null, undefined, [], "invalid", 42, {}, { brands: "not-an-array" }, { error: "failed" }])(
    "returns null for malformed or missing collections: %o",
    (payload) => expect(normalizePublicWidgetCollection(payload)).toBeNull(),
  );
});
