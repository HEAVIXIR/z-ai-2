# HEAVIX Marketplace Wallet & Promotional Credits — Architecture Proposal

Status: design-only proposal. No schema migration, payment activation, balance mutation, or production change is included.

## Decision

Design the wallet now, implement it after the listing creation and featured-payment lifecycle is stable. The wallet should be a shared marketplace capability, not a replacement for subscriptions and not a balance field on User.

The marketplace wallet belongs in the Main PostgreSQL database (prisma/schema.prisma). Do not reuse the Store Center's legacy WalletTransaction or Customer.walletBalanceIrr: Store Center is a separate database/domain, and cross-database transactions are not atomic. A marketplace listing payment and a Store wallet write must never be coupled.

## Product model

Every marketplace user gets a wallet automatically. The wallet UI shows two distinct balances:

1. Cash balance (prepaid): money the user deliberately tops up through an approved payment channel. It is not a reward and has a cash-origin audit trail. Withdrawal/refund rules must be explicit and legally reviewed before enabling cash-out; initial release should not support cash withdrawal.
2. HEAVIX credits (promotional): non-cash, non-transferable credits granted by HEAVIX for referrals, verified actions, campaigns, support compensation, or eligible trade milestones. Credits are redeemable only for eligible HEAVIX services.

Keep the balances separate in the ledger and in checkout. Do not silently convert promotional credits into cash or describe them as withdrawable money.

## Spend and checkout rules

- Listing creation remains free for the basic listing where the account's quota permits.
- The one-time featured option remains a per-listing product (currently 100,000 Toman), not a forced account subscription.
- At checkout, show: cash balance, promotional credit balance, eligible amount, remaining amount payable, and payment methods.
- Spend promotional credits first, then cash balance, then external payment only if the user explicitly chooses it. Make this order visible and configurable by product policy.
- Support partial credit redemption: e.g. 40,000 credits + 60,000 cash/external payment for a 100,000-Toman feature.
- A credit can be restricted by purpose (e.g. FEATURED_LISTING only), category, campaign, or expiry. Enforce restrictions on the server, not from client input.
- Existing PRO/PREMIUM plan entitlements remain distinct from wallet funds. Subscription-included featured slots are consumed before paid wallet funds only if product policy explicitly defines that order; never silently mix quota and money.
- A promotion paid for a specific listing must be linked to that listing and must not become an unrestricted balance refund.

## Ledger and financial invariants

Use an append-only, auditable ledger rather than a mutable balance as the source of truth.

Proposed Main DB models (names provisional):

- MarketplaceWallet: one per User; currency; cached available cash and promotional-credit totals for fast display; version/updatedAt.
- WalletEntry: immutable signed amount, bucket (CASH or PROMO), direction/reason, currency, source type/id, optional expiry, createdAt, actor, metadata. Unique idempotency key.
- WalletReservation: holds funds during checkout/payment handoff; status HELD | CAPTURED | RELEASED | EXPIRED; amount and bucket; unique checkout intent.
- WalletCheckout or a wallet allocation relation on Payment: records how a purchase was funded (promo amount, cash amount, external amount) and links to the listing/payment.
- Optional WalletCreditGrant campaign metadata: campaign code, eligibility, caps, validity, and grant reason.

All money amounts are integer minor units with an explicit currency. HEAVIX's current marketplace payment code uses BigInt and IRT/Toman conventions; normalize one canonical internal unit and convert only at provider boundaries. Never use floating-point amounts.

Invariants:
- Ledger entry + balance snapshot update + reservation/capture + associated payment state change occur in one Main DB transaction.
- Every mutation is idempotent and protected against concurrent double-spend (conditional update/version or serializable transaction).
- Never allow negative available balances.
- Do not delete ledger entries; corrections use compensating entries.
- A pending external payment does not credit the wallet. Credit only after verified provider settlement or approved manual receipt review.
- A failed/expired payment releases its reservation exactly once.
- A refund reverses the original funding allocations to their original buckets where policy permits; promotional grants are not converted into cash.
- Keep a complete audit trail for admin grants, adjustments, reversals, campaign rules, and redemption.

## Reward programmes (initial candidates)

1. Verified referral: reward both referrer and new user only after the new user completes defined quality milestones (verified phone/email, first approved listing, or first verified transaction). Do not reward merely for a click or signup.
2. Verified transaction reward: grant a fixed promotional credit after a qualifying HEAVIX-mediated deal is marked completed and passes dispute/fraud checks. Start with a capped pilot.
3. Sell-in-7-days campaign: reward only after a qualifying completed transaction, not just opting into the campaign or marking an item sold.
4. Seller activation: one-time welcome credit after the first approved listing or profile completion, with per-account and per-device abuse controls.
5. Service recovery: admin can grant promotional credits with mandatory reason and audit record instead of manually changing an ordinary listing to featured.
6. Campaign bonuses: time-limited, purpose-restricted credits for categories, new sellers, or low-inventory verticals.

## Abuse and policy controls

- Referral rewards require unique referred identity and anti-self-referral checks; delay issuance until the qualifying event.
- Apply caps per user, phone, device/risk cluster, campaign, and time window; monitor velocity and repeated reversals.
- Revoke unspent promotional credits by compensating ledger entries when fraud is confirmed. Do not silently alter historical entries.
- Promotional credit expiry is campaign-specific and clearly disclosed before grant and in wallet history.
- No peer-to-peer transfer, cash-out, or sale of credits in the first release.
- Admin grants require a permission, reason, actor, and audit event. Bulk grants require campaign ID, cap, preview, and dry-run.
- Terms must state credits have no cash value, are non-transferable, and are redeemable only for listed HEAVIX services, subject to applicable law. Legal/tax review is required before selling prepaid cash balance or offering cash withdrawal.

## Wallet UI

Profile > Wallet:
- Available cash balance
- Available promotional credits
- Pending/reserved amount
- Clear transaction history with labels (top-up, reward, spend, expiry, reversal, refund)
- Each promotional grant shows source, restrictions, and expiry
- Top-up flow (disabled until payment and refund policy are approved)
- Help link explaining cash vs promotional credit

Listing Step 8:
- Keep the existing free listing choice.
- If the user selects featured placement, display eligible plan quota and wallet funding separately.
- Show a clear funding breakdown before confirmation.
- Do not show admin/owner entitlements to ordinary users.

Admin:
- Wallet lookup and read-only ledger view.
- Grant/revoke via compensating entry with mandatory reason and permission.
- Campaign management with eligibility, cap, validity, and budget.
- Reconciliation report for external payments, wallet allocations, reservations, and captures.

## Delivery sequence

Now (design only): preserve this architecture and avoid introducing a user.balance column or reusing the Store wallet.

After listing flow is stable:
1. Add Main DB schema and additive migration for wallet, entries, reservations, and idempotency constraints.
2. Add read-only wallet summary/history API and profile UI.
3. Add admin audited promotional-credit grant/reversal.
4. Add wallet allocation to the existing one-time featured-listing payment flow; test partial and full credit redemption, retries, concurrent checkout, expiry, and refunds using disposable PostgreSQL.
5. Add top-ups only after gateway settlement, manual review, reconciliation, and applicable legal/tax policy are verified.
6. Launch one capped referral/transaction-reward pilot; expand only after fraud and unit-economics review.

## External patterns reviewed

- Etsy issues listing credits through seller referrals; the credits apply to listing fees, are non-transferable, and cannot be redeemed for cash. This supports purpose-restricted credits rather than a generic cash-like reward.
- Etsy's free-listing credits are applied to future listing fees, not purchases or previously accrued fees.
- eBay uses promotional credits against promoted-listing fees, with eligibility and campaign windows. This supports campaign-scoped advertising credits.
- Moloco's marketplace advertising wallet explicitly separates prepaid funds from promotional credits and spends credits before prepaid funds. This is a useful operational pattern for HEAVIX's two-bucket wallet.

## Scope exclusions for this phase

No schema changes, migrations, UI changes, live payment activation, referral reward grants, wallet top-ups, or production deployment are authorized by this design note.
