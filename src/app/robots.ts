import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { IS_PREVIEW_DEPLOYMENT, SITE_BASE_URL } from "@/lib/site-config";

/**
 * Production public pages remain crawlable; API endpoints are disallowed.
 * Preview is an isolated, non-indexable environment and disallows all crawlers
 * to avoid spending the constrained Preview Worker CPU budget on bot traffic.
 * Preview intentionally omits the sitemap.
 */
export const revalidate = 3600;
export const runtime = "nodejs";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: IS_PREVIEW_DEPLOYMENT
      ? [{ userAgent: "*", disallow: "/" }]
      : [
          {
            userAgent: "*",
            allow: "/",
            disallow: ["/api/"],
          },
        ],
    ...(!IS_PREVIEW_DEPLOYMENT
      ? {
          sitemap: absoluteUrl("/sitemap.xml"),
          host: SITE_BASE_URL,
        }
      : {}),
  };
}
