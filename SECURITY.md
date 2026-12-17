# BENNYZ — Security audit & remediation

Status: **hardened, not "secure".** Items below were implemented and verified via unit tests, TypeScript checks, and production build; live Razorpay, Supabase RLS, and Shopify checkout flows remain **untested** without live credentials.

## Vulnerabilities found → fix
| # | Finding (file) | Severity | Fix |
|---|---|---|---|
| 1 | `verify-payment` recomputed totals from client-sent items and never checked what was paid | Critical | Cart/address/amount stored server-side at `create-order` (`payment_intents`). Verify uses only that snapshot, fetches payment from Razorpay API, and checks `order_id`, `amount`, `currency`, and `status === 'captured'` |
| 2 | Same signed payment could create unlimited orders (replay) | Critical | DB unique indexes on `razorpay_order_id` / `razorpay_payment_id`; replays return the existing order |
| 3 | Webhook verified `JSON.stringify(req.body)`, not raw body; no duplicate handling | High | Raw-body HMAC (`bodyParser: false`), `webhook_events` dedupe by event id, shared `finalizeIntent()` |
| 4 | Admin used a shared secret typed into a web page | High | Supabase login + `admin_users` allow-list, rate-limited, validated PATCH, `https://`-only tracking URLs |
| 5 | Order tracking allowed enumeration and leaked PII | High | Random 10-char order numbers, IP + per-order rate limits, uniform "not found" message, masked guest output |
| 6 | COD lacked validation, caps, rate limits, and error checks | High | Strict address/GSTIN validation, qty/line caps, server price, COD value cap, IP + phone rate limits, 10-min idempotency guard |
| 7 | `.env` / `.git` inside distribution zips | High | Excluded from package; `.env.example` contains variable names only |
| 8 | Hardcoded Supabase URL fallback in server (`supabaseAdmin.ts`) and client (`src/lib/supabase.ts`) | Low | Both server and browser clients now read strictly from environment variables |
| 9 | Missing security headers / CSP | Medium | HSTS, `nosniff`, `X-Frame-Options: DENY`, Referrer-Policy, Permissions-Policy, and CSP in `vercel.json` |
| 10 | `react-router` high-severity advisories | High | `react-router-dom` `7.18.8`, `npm audit` = 0 vulnerabilities |
| 11 | `orders` table writable by `authenticated` role grants | Medium | `revoke insert/update/delete`; RLS select-own only |
| 12 | Demo checkout path (`handleDemoOrder`, `is_demo` cache) & fake newsletter/contact forms | Medium | Demo checkout removed; COD works independently when Razorpay is disabled; newsletter backed by `/api/newsletter` + RLS-locked `newsletter_subscribers`; contact uses `mailto:` |
| 13 | Server `CATALOG_PRICES_INR` duplicated frontend products & had stale IDs | Medium | Single-source `src/data/catalog.config.ts` generates `api/_lib/pricing.generated.ts` via `npm run sync:pricing` |

## Remaining risks
- In-memory rate limiting (`api/_lib/security.ts`) is per serverless instance. Add Vercel Firewall rate-limit rules or Upstash Redis for global enforcement.
- CSP uses `style-src 'unsafe-inline'` (needed for inline styles/Tailwind utility attributes). Test live Razorpay popup and Shopify redirects in a real browser with live/test keys and inspect console for CSP messages.
- `api/newsletter` requires running the updated `supabase/migrations_security.sql` (`newsletter_subscribers` table) in Supabase SQL Editor.
- Live Razorpay, Supabase RLS, and Shopify Storefront API flows have not been executed against live external accounts.

## Deploy steps
1. Supabase → SQL Editor: run `supabase/schema.sql`, then `supabase/migrations_security.sql`.
2. Add yourself as admin: `insert into admin_users (user_id) select id from auth.users where email='YOUR_EMAIL';`
3. Vercel env vars (see `.env.example`). Webhook URL: `https://YOUR_DOMAIN/api/razorpay-webhook`, events `payment.captured`, `payment.failed`.
4. Rotate any Supabase service-role key or Razorpay secrets if they were ever shared.
