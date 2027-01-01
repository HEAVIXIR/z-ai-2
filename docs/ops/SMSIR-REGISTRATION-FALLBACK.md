# HEAVIX — SMS.ir Registration Fallback

## Product behavior

- Google/Gmail remains the primary registration verification channel.
- SMS.ir is a user-triggered alternative when the email code is not received, both immediately after registration and from the existing-account verification recovery page (`/verify-email`).
- Registration never sends an SMS automatically. The user must explicitly choose the mobile option; SMS.ir Verify messages may incur provider charges. Choosing SMS invalidates any active email OTP so only the newest channel remains usable.
- SMS verification sets `User.mobileVerified=true` and activates only a `PENDING` account. It does not set `emailVerified=true`.
- Login accepts an account only when its status is `ACTIVE` and either email or mobile is verified. Listing, Wanted, company creation, and company invitation workflows accept either verified contact, while still requiring a registered mobile number where applicable.
- The existing `VerificationCode` model is reused with `type="SMS"`; no Prisma schema migration is required. Mobile verification clears `verificationDeadline`, and cleanup jobs exclude mobile-verified users.

## SMS.ir panel setup

1. Create or select an API key in the SMS.ir developer panel. Store it only as a server-side secret.
2. Create/approve a Verify template in the panel's fast-send section.
3. Ensure the template has a dynamic parameter whose name matches `SMSIR_OTP_PARAMETER_NAME` exactly (default: `Code`).
4. Set the approved template ID in `SMSIR_OTP_TEMPLATE_ID`.
5. Configure in the **Cloudflare Preview environment only**:
   - Secret: `SMSIR_API_KEY`
   - Variable: `SMSIR_OTP_TEMPLATE_ID`
   - Variable: `SMSIR_OTP_PARAMETER_NAME` (optional; defaults to `Code`)
6. Do not configure Production/Main until a separate release approval is given. This code change does not change any Cloudflare secret.

## Provider contract

The server calls `POST https://api.sms.ir/v1/send/verify` with the `x-api-key` header and JSON body `{ mobile, templateId, parameters: [{ name, value }] }`. The application response must contain `status: 1`; HTTP 200 alone is not considered success.

Only Iranian mobile numbers are accepted by this fallback. National `09xxxxxxxxx`, `9xxxxxxxxx`, and country-code forms `+989xxxxxxxxx`, `989xxxxxxxxx`, `00989xxxxxxxxx` are normalized to national format.

## Abuse and secret controls

- SMS send is limited to 3 requests/hour per IP and account, with a 60-second database-backed per-account resend cooldown.
- Code verification is limited to 5 attempts/hour per IP and account.
- Codes are cryptographically random, six digits, bcrypt-hashed at rest, expire after 10 minutes, and are consumed once.
- Failed delivery invalidates the just-created challenge. OTPs, API keys, full mobile numbers, and provider response bodies are never logged or returned.
- Rate-limit counters use HEAVIX's existing per-runtime limiter; they are best-effort per Worker isolate, not a globally shared quota.
- Tests mock the provider and never send real SMS.

## Deliberately unchanged

- Password reset remains email-verified and email-delivered. SMS password reset is a separate future feature; users who registered via mobile should keep access to their email or complete email verification before relying on email-based password recovery.
- Owner/admin bootstrap continues to require verified email; mobile-only registration cannot bootstrap an administrator.

## Operational boundary

This implementation does not set Cloudflare secrets, create an SMS.ir template, purchase credit, or send a real message. The recovery page resolves an existing PENDING account by its registration email, so the user does not need to register again. After Preview configuration, perform one explicitly approved end-to-end test because it may consume SMS credit.
