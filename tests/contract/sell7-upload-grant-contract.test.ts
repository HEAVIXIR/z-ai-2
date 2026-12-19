import { describe, expect, it } from "vitest";
import fs from "node:fs";

const read = (file: string) => fs.readFileSync(file, "utf8");

describe("Sell7 private upload grant contract", () => {
  it("keeps the Prisma and Preview schemas aligned with an additive one-application grant", () => {
    const schema = read("prisma/schema.prisma");
    const preview = read("prisma/preview-schema.prisma");
    for (const source of [schema, preview]) {
      expect(source).toContain("model SellIn7DaysUploadGrant");
      expect(source).toContain("tokenHash     String   @unique");
      expect(source).toContain("maxUploads    Int      @default(8)");
      expect(source).toContain("uploadCount   Int      @default(0)");
      expect(source).toContain("applicationId String?  @unique");
      expect(source).toContain("consumedAt    DateTime?");
      expect(source).toContain("mediaAssetIds    Json?");
      expect(source).toContain("uploadGrant      SellIn7DaysUploadGrant?");
    }
  });

  it("adds the grant table without destructive changes", () => {
    const migration = read("prisma/migrations/20261210193000_sell7_b2_upload_grants/migration.sql");
    expect(migration).toMatch(/ADD COLUMN IF NOT EXISTS "mediaAssetIds" JSONB/);
    expect(migration).toMatch(/CREATE TABLE IF NOT EXISTS "SellIn7DaysUploadGrant"/);
    expect(migration).toContain('"SellIn7DaysUploadGrant_tokenHash_key"');
    expect(migration).toContain('"SellIn7DaysUploadGrant_applicationId_key"');
    expect(migration).toContain("ON DELETE SET NULL ON UPDATE CASCADE");
    expect(migration).not.toMatch(/\bDROP\s+(TABLE|COLUMN)\b/i);
  });

  it("creates hashed, short-lived, rate-limited upload capabilities", () => {
    const intent = read("src/app/api/sell-in-7-days/upload-intent/route.ts");
    const policy = read("src/lib/sell7-upload-grant.ts");
    const rateLimits = read("src/lib/rate-limit-presets.ts");
    expect(rateLimits).toContain("SELL_IN_7_DAYS_UPLOAD_INTENT");
    expect(rateLimits).toContain("SELL_IN_7_DAYS_UPLOAD");
    expect(intent).toContain("checkCsrf(request)");
    expect(intent).toContain("SELL_IN_7_DAYS_UPLOAD_INTENT");
    expect(intent).toContain("createSell7UploadCapability()");
    expect(intent).toContain("SELL7_UPLOAD_GRANT_TTL_MS");
    expect(intent).toContain('"Cache-Control": "private, no-store"');
    expect(policy).toContain('randomBytes(32).toString("base64url")');
    expect(policy).toContain('createHash("sha256")');
    expect(policy).toContain("SELL7_UPLOAD_MAX_IMAGES = 8");
    expect(policy).toContain("SELL7_UPLOAD_MAX_IMAGE_BYTES = 500_000");
  });

  it("limits the actual streamed request body, each image, the grant and private staging", () => {
    const upload = read("src/app/api/sell-in-7-days/uploads/route.ts");
    const bodyLimit = read("src/lib/request-body-limit.ts");
    expect(upload).toContain("checkCsrf(request)");
    expect(upload).toContain("readCapabilityToken(request)");
    expect(upload).toContain("SELL_IN_7_DAYS_UPLOAD");
    expect(upload).toContain("readRequestBodyWithinLimit(request, MAX_REQUEST_BYTES)");
    expect(upload).toContain('formData.get("assetId")');
    expect(upload).toContain("getAsset(requestedAssetId)");
    expect(upload).toContain("assetId: requestedAssetId");
    expect(upload).toContain("idempotent: true");
    expect(upload).not.toContain("request.formData()");
    expect(upload).toContain("uploadCount: { lt:");
    expect(upload).toContain('uploadedBy: grant.id');
    expect(upload).toContain("auditActorId: null");
    expect(upload).toContain('entityType: "SellIn7DaysUploadGrant"');
    expect(upload).toContain('visibility: "PRIVATE"');
    expect(upload).toContain("maxOutputBytes: SELL7_UPLOAD_MAX_IMAGE_BYTES");
    expect(upload).toContain("data: { uploadCount: { decrement: 1 } }");
    expect(upload).toContain("file.size > SELL7_UPLOAD_MAX_IMAGE_BYTES");
    expect(bodyLimit).toContain("totalBytes > maxBytes");
    expect(bodyLimit).toContain("reader.cancel()");
    const media = read("src/lib/media-service.ts");
    const form = read("src/app/sell-in-7-days/register/RegisterForm.tsx");
    expect(media).toContain("assetId?: string");
    expect(media).toContain("input.assetId ?? randomAssetId()");
    expect(form).toContain("uploadId: crypto.randomUUID().replaceAll");
    expect(form).toContain('formData.append("assetId", image.uploadId)');
    expect(upload).not.toContain("getCurrentUser");
  });

  it("atomically consumes a grant with exactly 3-8 verified private staged assets", () => {
    const route = read("src/app/api/sell-in-7-days/route.ts");
    expect(route).toContain("readRequestBodyWithinLimit(req, 32_768)");
    expect(route).toContain('import { readRequestBodyWithinLimit } from "@/lib/request-body-limit"');
    expect(route).not.toContain("await req.text()");
    expect(route).toContain("assetIds.length < 3");
    expect(route).toContain("assetIds.length > 8");
    expect(route).toContain('asset.status !== "STAGED"');
    expect(route).toContain('asset.visibility !== "PRIVATE"');
    expect(route).toContain('asset.entityType !== "SellIn7DaysUploadGrant"');
    expect(route).toContain("mediaAssetIds: assetIds");
    expect(route).toContain("db.$transaction(async (tx) =>");
    expect(route).toContain("tx.sellIn7DaysUploadGrant.updateMany");
    expect(route).toContain("applicationId: created.id, consumedAt: grantNow");
    expect(route).toContain("SELL7_UPLOAD_GRANT_ALREADY_CONSUMED");
    expect(route).toContain("idempotent: true");
  });
});
