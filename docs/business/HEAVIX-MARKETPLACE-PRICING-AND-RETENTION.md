# HEAVIX Marketplace Pricing & Retention (v1 proposal)

All prices are in Iranian toman. The BASIC plan remains free; ordinary listing publication must not require a paid subscription.

## Subscription prices

| Offer | Monthly | Annual (10% discount) |
|---|---:|---:|
| BASIC | 0 | 0 |
| PRO / حرفه‌ای | 500,000 | 5,400,000 |
| PREMIUM / ویژه | 1,000,000 | 10,800,000 |

Annual prices are a proposal derived from the monthly prices and a 10% commitment discount.

## Monthly listing quotas (owner proposal)

| Account tier | Ordinary listings per calendar month | Featured listings per calendar month |
|---|---:|---:|
| BASIC | 2 | 0 |
| PRO | 2 | 4 |
| PREMIUM | 4 | 8 |

Rules:
- Ordinary and featured listings use separate counters; a featured listing consumes only the featured quota.
- Count by listing creation time in the calendar month using the service's configured timezone. Deleting, unpublishing, rejecting, or archiving a listing does not restore quota.
- Counters reset at the start of each calendar month; unused quota does not roll over.
- Resolve tier from the authenticated user's active, unexpired server-side subscription. Never trust a client-supplied plan, quota, or listing class.
- Failed validation/transactions do not consume quota; concurrent submissions must not exceed either bucket.
- Show both remaining counters in the listing flow and return a clear upgrade/limit response when a bucket is exhausted.
- Paid one-off featured promotion is separate from subscription quota.

**Implementation status: specified, not yet enforced.** The current schema/API has one active-listing cap (SubscriptionPlan.maxListings) and a permanent Listing.featured boolean, but no separate monthly ordinary/featured counters or time-bounded featured entitlement. Do not advertise these quotas as live until schema changes, transactional server-side enforcement, and UI counters are implemented and tested. A schema migration and a defined featured-placement duration/expiry are required before activation.

## Listing promotion

- One-time Featured Listing: 100,000 per listing, independent of subscription.
- Payment must be verified server-side before the listing is marked featured.
- Featured placement is not seller verification; verification is earned only through the verification process.
- Featured duration and expiry must be explicit; never grant permanent featured placement for a one-time payment.

## Optional add-ons (proposal, not enabled)

| Add-on | Suggested price | Billing |
|---|---:|---|
| Priority placement / first-row slot | 150,000 | per listing, 7 days |
| Selected listings section | 200,000 | per listing, 7 days |
| Advanced listing analytics | 75,000 | per seller / month |
| Priority lead notifications | 150,000 | per seller / month |
| Professional seller profile badge | Included in PRO/PREMIUM | while subscription active |
| Verified seller badge | Not purchasable | awarded only after verification |

Do not enable add-ons until entitlement, duration, payment, refund, and expiry paths are implemented.

## Retention and referral offers (proposal)

1. Two consecutive paid monthly renewals on the same plan: 50% off the third monthly renewal.
2. Three-month prepayment: 5% off; six-month prepayment: 10% off. These must not stack with the consecutive-renewal reward.
3. Referral: after the invited customer completes their first verified subscription payment, issue 100,000 toman promotional credit to the referrer and 50,000 toman to the new customer. Credit is non-cash, expires after 90 days, and cannot be withdrawn.
4. Renewal reminders: 7 days and 1 day before expiry; no silent renewal or charge.
5. Display savings, eligibility, expiry, stacking rules, and final payable amount before checkout.

## Safety and implementation gates

- No payment, coupon, referral credit, or entitlement is activated from a client-side success flag; verified provider callback is the source of paid status.
- Store catalogue amounts in toman consistently with the existing Zarinpal adapter contract.
- Preserve immutable payment history and issue a receipt/invoice for each successful charge.
- A paid subscription must not imply identity or seller verification.
- Do not enable add-ons or reward credits until server-side accounting and refund paths are implemented and tested.
