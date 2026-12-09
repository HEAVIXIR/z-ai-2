# HEAVIX Marketplace Pricing & Retention (v1 proposal)

All prices below are in Iranian toman. Subscription prices are recurring catalogue prices; the final amount is always calculated server-side from the active plan. The free BASIC plan remains available and publishing an ordinary listing must not require a paid subscription.

## Approved base prices

| Offer | Monthly | Annual (10% discount) |
|---|---:|---:|
| BASIC | 0 | 0 |
| PRO / حرفه‌ای | 500,000 | 5,400,000 |
| PREMIUM / ویژه | 1,000,000 | 10,800,000 |

The annual prices are an initial proposal derived from the approved monthly prices and a 10% annual commitment discount. Do not silently change these prices in the admin catalogue.

## Listing promotion

- Subscription monthly featured quotas remain separate from one-time paid promotion: BASIC 0, PRO 4, PREMIUM 8 per UTC calendar month.
- One-time Featured Listing: 100,000 per listing, independent of subscription.
- A user may buy this during listing submission or later from listing management.
- Payment must be verified server-side before the listing is marked featured.
- Featured placement is not a seller-verification badge. Verification is earned through the actual verification process.
- Featured duration and expiry must be represented explicitly before activation; never grant a permanent featured flag for a one-time payment.

## Optional add-ons (proposal, not yet enabled for sale)

| Add-on | Suggested price | Billing |
|---|---:|---|
| Priority placement / first-row slot | 150,000 | per listing, 7 days |
| Selected listings section | 200,000 | per listing, 7 days |
| Advanced listing analytics | 75,000 | per seller per month |
| Priority lead notifications | 150,000 | per seller per month |
| Professional seller profile badge | Included in PRO/PREMIUM | while subscription active |
| Verified seller badge | Not purchasable | awarded only after verification |

Prices for add-ons are proposals and must remain disabled until a server-side entitlement, duration, payment and refund path is implemented.

## Retention and referral offers (proposal)

1. Two consecutive paid monthly renewals on the same plan: 50% off the third monthly renewal.
2. Three-month prepayment: 5% off; six-month prepayment: 10% off. These are optional bundle terms and must not stack with the consecutive-renewal reward.
3. Referral: after the invited customer completes their first verified subscription payment, issue 100,000 toman promotional credit to the referrer and 50,000 toman to the new customer. Credit is non-cash, expires after 90 days, and cannot be withdrawn.
4. Renewal reminders: 7 days and 1 day before expiry; a short grace period may preserve account access but must not silently renew or charge a payment method.
5. Display savings, eligibility, expiry, stacking rules and final payable amount before checkout.

## Safety and implementation gates

- No payment, coupon, referral credit or entitlement is activated from a client-side success flag.
- A verified provider callback is the sole source of paid status.
- Store all catalogue amounts in toman consistently with the existing Zarinpal adapter contract.
- Preserve immutable payment history and issue a receipt/invoice for each successful charge.
- Do not use a paid subscription to imply identity or seller verification.
- Do not enable the proposed add-ons or reward credits until their server-side accounting and refund paths are implemented and tested.
- Existing admin-managed features, active-listing caps, image limits, and support settings must remain unchanged when approved prices and quotas are refreshed.
