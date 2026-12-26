# HEAVIX monthly listing quotas

## Monthly publication allowance

| Account plan | Ordinary listings / calendar month | Featured listings / calendar month |
|---|---:|---:|
| BASIC | 2 | 0 |
| PRO | 2 | 4 |
| PREMIUM | 4 | 8 |

Existing subscription entitlements remain intact, including simultaneous active-listing caps, per-listing image limits, analytics, AI access, priority leads, company page, verification status, and support level. The monthly ordinary quota is configured by `SubscriptionPlan.monthlyOrdinaryListings`; the monthly featured quota uses the existing admin-managed `SubscriptionPlan.featuredCredits` field. Existing `maxListings` continues to mean simultaneously active supply listings and is not repurposed.

## Counting and renewal rules

- Quotas are independent. Ordinary listings consume only the ordinary bucket; subscription-featured listings consume only the featured bucket.
- The quota period is the UTC calendar month. Unused quota does not roll over.
- Every accepted listing creation consumes one quota, even if the listing is later deleted, unpublished, rejected, archived, or otherwise removed. The quota ledger intentionally has no cascading foreign key to Listing so deletion cannot refund quota.
- Quota use is written in the same serializable transaction as listing creation. Concurrent requests cannot both spend the final slot.
- The active subscription and plan are resolved from the authenticated account on the server. Client-provided plan names and quota counts are ignored.
- The listing form reads `GET /api/listings/quota` to show the current period's limits and remaining allowance.
- Featured placement granted by the subscription lasts one calendar month from activation. End-of-month dates clamp to the final day of the following month (for example, January 31 to February 28/29).
- The separate active-listing cap remains enforced in addition to the monthly creation quotas.

## Implementation notes

- The plan catalogue remains editable through the admin subscription-plan API. The new ordinary quota field is accepted by the same strict parser; the existing featured-credit field remains editable.
- The one-time paid featured-promotion checkout is a separate purchase path and is not implemented by this quota feature. It must not be treated as subscription quota.
- Existing legacy featured listings with no `featuredUntil` retain their existing admin-managed display behavior. Subscription-created featured listings carry an explicit expiry.
- No production database, production deployment, or live payment configuration is changed by this implementation branch.
