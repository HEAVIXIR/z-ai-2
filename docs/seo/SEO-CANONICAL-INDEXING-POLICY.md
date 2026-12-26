# HEAVIX SEO canonical and indexing policy

**Status:** Active policy for canonical Integration  
**Last reviewed:** 2026-12-18  
**Source of truth:** current Integration routes, metadata handlers, sitemap and robots route.

## Canonical public routes

| Content | Canonical URL | Alternate or legacy behavior |
|---|---|---|
| Articles | /articles/{slug} | Published /knowledge/{slug} detail paths permanently redirect to the canonical article URL. /knowledge remains the article index. |
| Product models | /brands/{brandSlug}/models/{modelSlug} | Global /models/{slug} redirects only when exactly one active model matches. Ambiguous matches render a noindex selector; no arbitrary model is selected. |
| Companies | /companies/{slug} | Company pages use active company records and published supply inventory. |
| Brands | /brands/{slug} | Inactive or non-selectable brands are not public SEO entities. |
| Listings | /listings/{slug} | Only published supply listing types are public detail pages and sitemap entries. |

The canonical supply listing types are maintained in src/lib/transaction-type-routing.ts: SALE, RENT, AUCTION, and the retained SERVICE_OFFER alias. Demand-side records must not be indexed as supply listing detail pages.

Product-model slugs are unique within a brand, not necessarily across all brands. A global model URL must never select an arbitrary first result.

## Sitemap inclusion rules

Production sitemap generation is request-time and uses the canonical site URL. Include:
- Static public pages such as /, /listings, /brands, /store, /knowledge, and /categories.
- Active categories and selectable active brands.
- Published listings whose type is in SUPPLY_LISTING_TYPES.
- Published articles at /articles/{slug}.
- Active companies with at least one published supply listing.
- Active product models whose brand is active and which have useful public content (a description, published listing content, or an active generation).

Honor each entity's SEOMetadata.robotsIndex, sitemap priority and change-frequency overrides. Entities explicitly marked noindex are omitted. Preview deployments return an empty sitemap.

Do not add private identifiers, tracking parameters, RFQ IDs, comparison-session IDs, or transactional query parameters to sitemap URLs. Keep sitemap eligibility aligned with the corresponding public detail route; a URL must not be emitted if the route would reject that record.

## Robots and noindex policy

### Production
- Public pages remain crawlable.
- /api/ is disallowed in robots.txt.
- The sitemap URL and canonical host are published.

### Preview
- All crawlers are disallowed at /.
- No sitemap or canonical host is published.
- Preview is isolated and must never become an indexable duplicate of Production.

### Private, personal, transactional, or utility pages
These pages publish page-level noindex metadata in Production and must not be blocked by Production robots rules, so crawlers can observe the noindex directive:
- Admin, dashboard and seller workspaces.
- Login and registration.
- Listing creation, request creation, RFQ creation/details and transport request flows.
- Compare and find-my-need utilities.
- Sell-in-7-days registration and tracking.
- Time-sensitive auction experiences and personal seller profiles.
- Ambiguous global model selector pages.

Use page or layout metadata with robots.index=false; choose follow behavior according to whether following public links is useful. Noindex is not access control. Authentication, authorization and server-side data filtering remain mandatory.

## SEO administration

The SEO control plane supports Company and ProductModel entities in addition to existing public entity types. Product-model canonical URLs and structured data must retain the owning brand context. Per-entity overrides may control title, description, canonical URL, OpenGraph fields, robots index/follow policy, sitemap priority and change frequency.

When an SEO update omits robots directives, preserve the existing robots policy rather than silently resetting it.

## Release and verification rules

- Keep Preview and Production crawler behavior separate.
- Test canonical article redirects and brand-scoped model resolution.
- Test that noindex overrides remove entities from the sitemap.
- Test sitemap eligibility against public route eligibility for listing and company records.
- Never treat noindex as authorization and never expose private data in metadata or structured data.
- This policy does not authorize Production deployment, database migration, seed execution or DNS changes.