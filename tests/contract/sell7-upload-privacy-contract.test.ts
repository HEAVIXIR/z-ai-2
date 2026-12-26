import { describe, expect, it } from "vitest";
import fs from "node:fs";

const read = (file: string) => fs.readFileSync(file, "utf8");

describe("Sell7 private media privacy contract", () => {
  it("allows the grant entity only in the private media sidecar allowlist", () => {
    const media = read("src/lib/media-service.ts");
    expect(media).toContain('"SellIn7DaysUploadGrant"');
  });

  it("requires media.read to enumerate application photos for staff", () => {
    const route = read("src/app/api/admin/sell-in-7-days/[id]/media/route.ts");
    expect(route).toContain('can(user.id, "media.read")');
    expect(route).toContain('asset.visibility !== "PRIVATE"');
    expect(route).toContain('asset.status !== "STAGED"');
    expect(route).toContain('asset.entityType !== "SellIn7DaysUploadGrant"');
    expect(route).toContain('"Cache-Control": "private, no-store"');
  });

  it("keeps stable media URLs behind the media.read check", () => {
    const route = read("src/app/api/media/[id]/route.ts");
    expect(route).toContain('can(user.id, "media.read")');
    expect(route).toContain("if (!isOwner && !isMediaAdmin");
    expect(route).toContain('"Referrer-Policy": "no-referrer"');
  });

  it("compresses campaign images in the browser before sending the capability upload", () => {
    const form = read("src/app/sell-in-7-days/register/RegisterForm.tsx");
    expect(form).toContain("prepareImageForUpload(image.file, FREE_LISTING_IMAGE_POLICY.maxImageBytes)");
    expect(form).toContain('fetch("/api/sell-in-7-days/upload-intent"');
    expect(form).toContain('fetch("/api/sell-in-7-days/uploads"');
    expect(form).toContain("Authorization: `Bearer ${token}`");
    expect(form).toContain("campaignImages.length < 3");
    expect(form).toContain("campaignImages.length > 8");
    expect(form).toContain("assetIds,");
    expect(form).not.toContain("localStorage.setItem");
  });

  it("shows private images in the admin detail view without exposing them in public tracking", () => {
    const client = read("src/app/admin/sell-in-7-days/SellIn7AdminClient.tsx");
    const tracking = read("src/lib/sell-in-7-days-public.ts");
    expect(client).toContain("/api/admin/sell-in-7-days/");
    expect(client).toContain("تصاویر خصوصی دستگاه");
    expect(tracking).not.toContain("mediaAssetIds");
    expect(tracking).not.toContain("assetIds");
  });
});
