import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ findMany: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: { brand: { findMany: mocks.findMany } } }));

import { GET } from "@/app/api/taxonomy/brands/public/route";

describe("GET /api/taxonomy/brands/public", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.findMany.mockResolvedValue([{ id: "b1", slug: "brand-one", name: "Brand One", logoUrl: null }]);
  });

  it("serves a safe active-brand projection", async () => {
    const response = await GET(new Request("https://example.test/api/taxonomy/brands/public?sort=featured&limit=12"));
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.brands).toHaveLength(1);
    expect(mocks.findMany).toHaveBeenCalledWith({
      where: { active: true, status: "ACTIVE" },
      orderBy: [{ featured: "desc" }, { name: "asc" }],
      take: 12,
      select: { id: true, slug: true, name: true, nameEn: true, logoUrl: true, featured: true },
    });
  });

  it("clamps the public result size and omits admin relations", async () => {
    await GET(new Request("https://example.test/api/taxonomy/brands/public?limit=999"));
    const args = mocks.findMany.mock.calls[0][0];
    expect(args.take).toBe(24);
    expect(args.select).not.toHaveProperty("aliases");
    expect(args.select).not.toHaveProperty("industries");
    expect(args.where).toEqual({ active: true, status: "ACTIVE" });
  });
});
