# BENNYZ — Security audit & remediation (Dec 2026)

Status: **hardened, not "secure".** Items below were fixed in code and type-checked/built; none were pen-tested against live Razorpay/Supabase.

## Vulnerabilities found → fix
| # | Finding (file) | Severity | Fix |
|---|---|---|---|
| 1 | `verify-payment` recomputed totals from **client-sent items** and never checked what was actually paid → pay ₹99 for a cheap cart, claim an expensive order | Critical | Cart/address/amount are stored server-side at `create-order` (`payment_intents`). Verify uses only that snapshot, fetches the payment from Razorpay's API, and checks order id, amount, currency and `captured` status |
| 2 | Same signed payment could create unlimited orders (replay) | Critical | DB unique indexes on `razorpay_order_id` / `razorpay_payment_id`; replays return the same order |
| 3 | Webhook verified `JSON.stringify(req.body)`, not the raw body; no duplicate handling; never created orders if browser closed | High | Raw-body HMAC (`bodyParser:false`), `webhook_events` dedupe by event id, shared `finalizeIntent()` so webhook or browser can finalise, whichever is first |
| 4 | Admin = one shared secret typed into a web page (brute-forceable, no roles) | High | Supabase login + `admin_users` allow-list, rate-limited, validated PATCH, https-only tracking URLs. Long-term: use Shopify Admin and delete this endpoint |
| 5 | Order tracking: unlimited guesses, order numbers = 6 digits of a timestamp, different 403/404 messages (enumeration), full address/GSTIN/payment ids returned | High | Random 10-char order numbers, per-IP and per-order rate limits, identical "not found" response, guests get masked/minimal data, owners get full data without internal ids |
| 6 | COD: no validation, no limits, no rate limit, replied "confirmed" even when DB insert failed | High | Strict address/GSTIN validation, qty/line caps, server price, COD value cap, IP + phone rate limits, 10-min duplicate guard, fails loudly if not stored |
| 7 | `.env` and `.git` inside the zip | High | Excluded from package; `.env.example` has names only. **Rotate any key that was ever in a shared/pushed .env** |
| 8 | Hardcoded Supabase URL fallback in server code | Low | Server reads env only |
| 9 | No security headers / CSP | Medium | HSTS, nosniff, frame deny, referrer, permissions, CSP (Razorpay, Supabase, Shopify, Google Fonts allowed) in `vercel.json` |
| 10 | `react-router` high-severity advisories (open redirect, ReDoS) | High | Upgraded to react-router-dom 7.18.8, `npm audit` = 0 vulnerabilities |
| 11 | Orders table writable by `authenticated` role grants | Medium | `revoke insert/update/delete`; RLS select-own only |

## Remaining risks
- In-memory rate limiting is per serverless instance. Add Vercel Firewall rate-limit rules or Upstash Redis.
- `CATALOG_PRICES_INR` in `api/_lib/pricing.ts` is a duplicate of the frontend catalogue; must be updated together until Shopify becomes the price source.
- CSP uses `style-src 'unsafe-inline'` (React inline styles). Test checkout in a real browser with test-mode Razorpay keys; adjust CSP if anything is blocked.
- Demo-order path in `Checkout.tsx` still exists for when Razorpay is not configured; remove before launch.
- react-router v7 upgrade is build-tested only; click-test all routes.
- No automated tests exist.

## Deploy steps
1. Supabase → SQL Editor: run `supabase/schema.sql`, then `supabase/migrations_security.sql`.
2. Add yourself as admin: `insert into admin_users (user_id) select id from auth.users where email='YOUR_EMAIL';`
3. Vercel env vars (see `.env.example`). Webhook URL: `https://YOUR_DOMAIN/api/razorpay-webhook`, events `payment.captured`, `payment.failed`.
4. Rotate Supabase service-role key and Razorpay secrets if they were ever shared.
