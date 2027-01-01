# HEAVIX — SMS Abuse Controls

**Scope:** Registration and existing-account SMS.ir verification fallback.  
**Environment:** Preview only. Production sending is fail-closed in this implementation.  
**Cost constraint:** No Durable Objects, paid add-ons, or new external counter service.

## Controls

1. **Turnstile:** The browser obtains a token for action `sms_send`. The server calls Cloudflare Siteverify and requires `success=true`, the exact action, and a hostname in `TURNSTILE_EXPECTED_HOSTNAMES`. Missing configuration, provider errors, expired/replayed tokens, and hostname/action mismatch fail closed.
2. **Shared atomic quotas:** PostgreSQL UPSERT counters are used inside one transaction. Keys are HMAC pseudonyms; raw phone, IP and account identifiers are not stored in the counter table.
3. **Limits:**
   - Phone: 1 request / 2 minutes, 3 / hour, 5 / 24 hours.
   - IP: 10 / hour, 30 / 24 hours.
   - Account: 3 / hour.
   - Preview-wide: 20 accepted send decisions / UTC day.
   Existing one-minute challenge cooldown remains an additional guard; the two-minute phone limit is stricter.
4. **Kill switch:** `SMSIR_SEND_ENABLED=true` is required, and the code additionally requires `HEAVIX_ENV=preview`. The default is off. Production remains disabled even if the flag is accidentally enabled.
5. **Privacy-safe events:** Structured events include event/outcome/reason/time and keyed HMAC tags only. OTPs, API keys, provider response bodies, full phone numbers, raw IPs and account IDs are never logged.

## Preview Worker configuration

Set these values only on the dedicated Preview Worker:

| Name | Type | Value |
|---|---|---|
| `SMSIR_SEND_ENABLED` | Variable | `true` only when ready to test |
| `SMSIR_API_KEY` | Secret | SMS.ir **Sandbox** API key |
| `SMSIR_OTP_TEMPLATE_ID` | Variable | `123456` for the documented Sandbox template |
| `SMSIR_OTP_PARAMETER_NAME` | Variable | `Code` |
| `TURNSTILE_SITE_KEY` | Variable | Public site key for the Preview hostname |
| `TURNSTILE_SECRET_KEY` | Secret | Server-side Turnstile secret |
| `TURNSTILE_EXPECTED_HOSTNAMES` | Variable | Exact Preview hostname, e.g. `heavix-preview.heavixir.workers.dev` |
| `SMS_ABUSE_HMAC_SECRET` | Secret | Random high-entropy secret used only for pseudonymous bucket identifiers |

Never place a secret in source control, a client bundle, screenshots, logs, or chat. Do not reuse the Production SMS.ir key for Sandbox. The public Turnstile site key is not a secret.

The API key and template settings must remain server-side. The Sandbox simulates provider responses; it does not deliver an actual SMS and does not prove handset delivery.

## Database change

Migration `20270101190000_sms_abuse_controls` adds the indexed `SmsAbuseCounter` table. It is committed to this feature branch only. It has **not** been applied to Preview or Production. Preview deployment remains blocked by the independently identified schema-drift gate; do not bypass that gate.

## Verification required before enabling Preview SMS

- Run route and helper tests, typecheck, lint, Prisma validation, and Cloudflare build.
- Apply the migration only through the approved Preview migration workflow after schema reconciliation and backup gates pass.
- Configure the Preview-only Turnstile widget and Sandbox credentials.
- Confirm all seven shared counter buckets and the global daily cap with concurrent tests.
- Confirm the kill switch blocks all sends when false and Production remains blocked.
- Only then perform a Sandbox API test. Sandbox does not send a real message.

No real SMS was sent by implementation or test code.
