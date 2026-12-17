# BENNYZ — Codebase Audit & Redesign Plan (Phase 1)

**Date:** 2026-12-17  
**Stack verified:** React `18.3.1`, TypeScript `5.7.2`, Vite `6.0.5`, Tailwind CSS `3.4.17`, `react-router-dom` `7.18.8`, `@supabase/supabase-js` `2.119.2`, `lucide-react` `0.469.0`, Razorpay Checkout (interim), Vercel Serverless Functions (`api/`).

---

## 1. Routes (`src/App.tsx`)

All 21 route entries currently registered (all eagerly imported — no `React.lazy`):

| Route | Component | Status / Notes |
|---|---|---|
| `/` | `Home` | Redesign to forest-green / antique-gold luxury editorial layout |
| `/shop` | `Shop` | Redesign + filter by collection (`PREMIUM`, `SOFT`, `VINTAGE`, `OLD SCHOOL`), colour, size, sort, search |
| `/product/:slug` | `ProductDetails` | Fix silent fallback to `PRODUCTS[0]` on unknown slug; remove `stockCount`; click-to-zoom gallery; hide unconfirmed specs |
| `/lookbook` | `Lookbook` | Update to 4 real products & real product photography |
| `/about` | `About` | Restyle to brand system; update tagline (`WEAR THE VIBES`), Est. 2025, Mumbai, India |
| `/story` | `About` | Alias to `About` |
| `/contact` | `Contact` | Fix fake form submission (`setSubmitted(true)`); wire real `mailto:` fallback or validated endpoint |
| `/faq` | `Faq` | Restyle; remove demo-checkout mention |
| `/shipping-policy` | `ShippingPolicy` | Restyle; fix dark-text class remnants; replace unconfirmed promises |
| `/returns-and-refunds` | `ReturnsPolicy` | Restyle; fix dark-text class remnants |
| `/privacy-policy` | `PrivacyPolicy` | Restyle; remove "demo mode" copy |
| `/terms-and-conditions` | `TermsAndConditions` | Restyle; update tagline and payment copy |
| `/cart` | `Cart` | Restyle; remove `XS` from size selector (`S–XXL`) |
| `/checkout` | `Checkout` | Restyle; **remove `handleDemoOrder` and `is_demo` cache**; preserve Razorpay & COD backend flows |
| `/login` | `Login` | Restyle; deduplicate Google OAuth button |
| `/register` | `Register` | Restyle; deduplicate Google OAuth button |
| `/account` | `Account` | Restyle; preserve Supabase profile & order history |
| `/track-order` | `TrackOrder` | Restyle; remove `is_demo` cache branch |
| `/invoice/:orderNumber` | `Invoice` | Restyle; remove `is_demo` label/fallback; keep print styling |
| `/admin` | `AdminOrders` | Restyle; preserve Supabase JWT + `admin_users` flow |
| `*` | `NotFound` | Redesign to match design-system reference ("Looks like you took a wrong turn.") |

**Missing route needed by Phase 4 navigation:**
- `/collections` — needed because header nav is `Home · Shop · Collections · About · Contact`.

---

## 2. Components & Contexts (`src/components/`, `src/context/`, `src/lib/`, `src/utils/`)

- `Header.tsx`: Currently shows `Shop · New Arrivals · Bestsellers · Lookbook · About` and an announcement bar. Needs script wordmark on left, `Home · Shop · Collections · About · Contact` nav, search trigger, bag trigger, account link, transparent-dark styling, and accessible mobile drawer.
- `Footer.tsx`: Currently uses `logo-wordmark-light.png` and `logo-crest-gold.png`, displays `@bennyz.wear` / `https://instagram.com` (unconfirmed placeholder social URL), and mentions old palette drops. Needs script wordmark, policy links, "Shipping across India", Est. 2025 / Mumbai, India, and omitted unconfirmed social icons.
- `BennyzLogo.tsx`: Renders PNG serif/crest logos (`/logo-wordmark-*.png`, `/logo-crest-*.png`). Reference design uses a script wordmark (`Bennyz`); PNG wordmark/crest can remain for neck-label details.
- `ProductCard.tsx`: Uses `stockCount` to disable quick-add sizes and displays `fit` / `category` metadata. Needs hover front→back swap, `S–XXL` selectable without hardcoded stock counts, `width`/`height`, `loading="lazy"`, `decoding="async"`, arched/notched gold border styling.
- `CartDrawer.tsx`: Slide-over bag with free-shipping progress bar and promo input (`EVERYDAY10`). Uses `XS–XXL` in `standardSizes` (should be `S–XXL`) and old palette copy in empty state.
- `DeliveryChecker.tsx`: Client-side Indian PIN code estimator (`checkIndianPinCode`). Functional for UX estimates; restyle to new tokens.
- `QuickSearchModal.tsx`: Searches `PRODUCTS` locally; contains hardcoded old collection chips (`Forest Green`, `Oxblood`, `Copper`, `Midnight`). Needs updating to the 4 real products/collections and CommerceProvider awareness.
- `SizeChartModal.tsx`: Renders `SIZE_CHART_DATA` (hardcoded placeholder measurements) with a dev notice telling users to edit `src/data/products.ts`. Must be driven from `siteConfig` placeholders and avoid exposing unconfirmed numbers or dev file paths to customers.
- `ToastNotification.tsx` & `ScrollToTop.tsx`: Clean utility components; restyle toast to new tokens.
- `AuthContext.tsx`: Supabase session, profile, Google OAuth, password reset. Solid; keep intact.
- `CartContext.tsx`: LocalStorage cart (`bennyz_cart_v1`), discount codes (`EVERYDAY10`, `BENNYZ10`), shipping calculation (`₹1,999` free threshold, `₹99` standard). Depends on `product.stockCount[size]` — must remove `stockCount` enforcement so `S–XXL` are selectable and validated server-side / by Shopify.
- `src/lib/supabase.ts`: **Issue found** — still contains hardcoded fallback `DEFAULT_SUPABASE_URL` and `DEFAULT_SUPABASE_PUBLISHABLE_KEY`. Should read strictly from `import.meta.env.VITE_SUPABASE_URL` and `import.meta.env.VITE_SUPABASE_ANON_KEY` (gracefully disabling auth if unset, consistent with `SECURITY.md` principle).

---

## 3. Backend & Database (`api/`, `supabase/`, `vercel.json`)

- `api/_lib/security.ts`: Rate limiting, raw body reader, `validateAddress`, `isPhone10`, `isPin6`, `isGstin`, `newOrderNumber`, `sha256`, `safeEqual`, `maskName`. Solid.
- `api/_lib/pricing.ts`: Contains **stale 13-product `CATALOG_PRICES_INR`** (`bennyz-001` through `bennyz-013`). Also `VALID_SIZES` includes `XS` (keep or restrict to `S–XXL` matching catalog). Must be synchronized with `src/data/catalog.config.ts` so server & client share the exact same 4 product IDs and INR prices.
- `api/_lib/razorpay.ts`: Basic-auth Razorpay `/v1/orders` and `/v1/payments/:id`. Solid.
- `api/_lib/supabaseAdmin.ts`: Service-role Supabase client, `persistConfirmedOrder` with unique-violation (`23505`) idempotency fallback and rollback on `order_items` failure. Solid.
- `api/_lib/finalize.ts`: Idempotent intent finalization verifying `order_id`, `currency === 'INR'`, `amount === intent.amount_paise`, `status === 'captured'`. Solid.
- `api/create-order.ts`, `api/verify-payment.ts`, `api/razorpay-webhook.ts`, `api/cod-order.ts`, `api/track-order.ts`, `api/admin-orders.ts`: All hardened per `SECURITY.md`.
- `api/payment-config.ts`: Returns `{ razorpayEnabled, keyId, mode }` where `mode` is `'demo' | 'test' | 'live'`. Update `'demo'` → `'cod_only'` / `'unavailable'` to match removal of demo checkout.
- `supabase/schema.sql` & `supabase/migrations_security.sql`: Complete RLS and unique-index setup.
- `vercel.json`: Contains strict CSP (already allows `fonts.googleapis.com`, `fonts.gstatic.com`, `checkout.razorpay.com`, `*.supabase.co`, `cdn.shopify.com`, `*.myshopify.com`) and security headers. Note: `tsconfig.json` only checks `src/`, so `api/` is not currently typechecked by `npm run build`.

---

## 4. Duplicated, Unused, and Broken Items

### Duplicated
1. **Product catalog & pricing**: `src/data/products.ts` and `api/_lib/pricing.ts` duplicate product IDs, names, and prices. Will be unified via `src/data/catalog.config.ts` + sync/generation script for `api/_lib/pricing.ts`.
2. **Google OAuth button SVG + Supabase notice**: Duplicated verbatim between `src/pages/Login.tsx` and `src/pages/Register.tsx`. Extract shared component.
3. **Promo code constants**: `EVERYDAY10` / `BENNYZ10` defined in `siteConfig.ts`, `CartContext.tsx`, and `api/_lib/pricing.ts`.
4. **Old tagline & brand copy**: `"Built for your everyday."` duplicated in `index.html`, `siteConfig.ts`, `termsContent.ts`, `Checkout.tsx`.

### Unused / Legacy Assets & Code
1. **16 legacy JPG files in `public/images/`**:
   - `collection-essentials.jpg`, `collection-forest.jpg`, `collection-midnight.jpg`, `collection-oxblood.jpg`, `collection-vintage.jpg`
   - `fabric-detail.jpg`, `fit-boxy.jpg`, `fit-oversized.jpg`, `fit-regular.jpg`
   - `hero-campaign.jpg` (already unused in UI, only referenced in `products.ts`)
   - `hero-palette-campaign.jpg`, `lookbook-street.jpg`
   - `tee-graphic-back.jpg`, `tee-ivory-back.jpg`, `tee-navy-front.jpg`, `tee-sand-graphic.jpg`
   All 16 will be deleted after all references are replaced with the 4 real products in `public/images/products/` (recorded in `CHANGELOG.md`).
2. **Legacy brand wordmark/crest PNGs (`public/logo-*.png`)**: Replaced in primary header/hero/footer by the script wordmark per the design reference; keep `logo-crest-*.png` only if used for subtle crest marks or document if unused.
3. **TypeScript `stockCount` & `PaletteCollection`**: Legacy types in `src/types/index.ts`.

### Broken / Misaligned
1. **Fake Newsletter (`Home.tsx`)**: Sets success state locally without persisting anywhere. Fix: either wire to a real rate-limited Vercel endpoint + locked-down Supabase `newsletter_subscribers` table, or hide until configured.
2. **Fake Contact Form (`Contact.tsx`)**: Sets `submitted = true` locally without sending an email or calling an API. Fix: wire to a `mailto:` fallback (or real endpoint) with honest UI copy.
3. **Demo Checkout Path (`Checkout.tsx`)**: When `!isRazorpayConfigured`, `handleSubmitCheckout` calls `handleDemoOrder()` even if `paymentMethod === 'cod'`, bypassing `/api/cod-order` and storing `is_demo: true` in `sessionStorage`. Must remove `handleDemoOrder` and `is_demo` cache from production builds; when Razorpay is not configured, show "Online payments are not available yet" and allow COD only.
4. **Silent 404 on ProductDetails (`ProductDetails.tsx`)**: Unknown `:slug` falls back to `PRODUCTS[0]` instead of rendering a Not Found view.
5. **Exposed Placeholder Strings (`ProductDetails.tsx`, `SizeChartModal.tsx`)**: Customer-facing UI renders `[Fabric weight / GSM — add verified mill spec]`, `[Model height — update]`, and instructions referencing `src/data/products.ts`. Must hide unconfirmed placeholder rows from customers.
6. **Hardcoded `src/lib/supabase.ts` fallback credentials**: Hardcodes a specific Supabase URL and publishable key instead of relying solely on `VITE_SUPABASE_*` env vars.
7. **Bundle Size**: Eager route imports produce a single large JS chunk (~667 kB warning). Fix with `React.lazy` + `Suspense`.
8. **Invalid CSS / Contrast Quirks**: `PolicyPages.tsx` has `text-brand-black` on headings/links (masked by parent `[&_h2]` overrides). `Checkout.tsx` uses `|| true` in Razorpay `method` config and `#171717` theme color.

---

## 5. Usage Map of Old Product Data & Images

| Target | Where Referenced |
|---|---|
| `src/data/products.ts` (`PRODUCTS`, 13 items `bennyz-001`..`bennyz-013`) | `Home.tsx`, `Shop.tsx`, `ProductDetails.tsx`, `Lookbook.tsx`, `QuickSearchModal.tsx` |
| `LOOKBOOK_LOOKS` (6 looks) | `Home.tsx`, `Lookbook.tsx` |
| `SIZE_CHART_DATA` | `SizeChartModal.tsx` |
| `stockCount` | `src/types/index.ts`, `src/data/products.ts`, `CartContext.tsx`, `ProductCard.tsx`, `ProductDetails.tsx` |
| `SPEC_PLACEHOLDERS` | `src/data/siteConfig.ts`, `src/data/products.ts`, `ProductDetails.tsx` |
| `/images/*.jpg` (16 legacy JPGs) | `src/data/products.ts` (all 13 products + `LOOKBOOK_LOOKS`), `src/pages/Home.tsx` (lines 85, 99, 191, 198, 205, 212, 255), `src/pages/About.tsx` (line 37) |
| `CATALOG_PRICES_INR` (`bennyz-001`..`bennyz-013`) | `api/_lib/pricing.ts` |

---

## 6. Step-by-Step Plan (Phases 2–6)

1. **Phase 2 — Brand System**:
   - Update `index.html` (Google Fonts: `Cormorant Garamond`, `Pinyon Script` / `Great Vibes`, `Plus Jakarta Sans`; brand `<title>`, meta tags, `WEAR THE VIBES`).
   - Update `tailwind.config.js` and `src/styles/index.css` with exact tokens (`bg: #07180F`, `bg-2: #102319`, `card: #14271D`, `ivory: #E9DCC0`, `gold: #B69A68`, `burgundy: #77352F`, `muted: #B7AE9B`), antique-gold arched/notched border utilities, subtle hover transitions, focus-visible rings, and WCAG AA contrast.
   - Update `src/data/siteConfig.ts` (brand name `BENNYZ`, tagline `WEAR THE VIBES`, Est. `2025`, city `Mumbai, India`, shipping copy `Shipping across India`, `[confirm with brand]` spec/size-chart/social placeholders).
   - Commit checkpoint.

2. **Phase 3 — Product Data & Images**:
   - Create `src/data/catalog.config.ts` as the single source of truth for the 4 products (`time-moves-forest`, `cool-blue-floral`, `bollywood-black`, `sunday-ivory`), prices (₹1,799 on `time-moves-forest`; `// TODO confirm price` on the other 3), colours, collections (`PREMIUM`, `SOFT`, `VINTAGE`, `OLD SCHOOL`), and exact WebP paths + pixel dimensions from `public/images/products/`.
   - Update `src/data/products.ts` and `src/types/index.ts` (remove `stockCount`, support multi-image `details[]` array, selectable `S–XXL`).
   - Create sync script `scripts/sync-pricing.mjs` (documented in `package.json` / `README.md`) to generate `api/_lib/pricing.generated.ts` (imported by `api/_lib/pricing.ts`) from `src/data/catalog.config.ts`, removing all old `bennyz-001`..`013` IDs.
   - Delete the 16 obsolete `/images/*.jpg` files once unreferenced and record in `CHANGELOG.md`.
   - Update `ProductCard.tsx`, `ProductDetails.tsx`, `CartContext.tsx`, `CartDrawer.tsx`, `QuickSearchModal.tsx`, `SizeChartModal.tsx`, `Lookbook.tsx`.
   - Commit checkpoint.

3. **Phase 4 — Pages, Accessibility, SEO, & Performance**:
   - Add reusable `Seo` helper (per-page `<title>`, meta description, Open Graph tags, single `<h1>` per page) and `ArchCard` / gold ornament UI primitives.
   - Build `Header.tsx` (`Home · Shop · Collections · About · Contact`, script wordmark, Search, Bag, Account, mobile menu) and `Footer.tsx` (policies, Mumbai/India, Est. 2025, omit unconfirmed socials).
   - Redesign `Home.tsx` (hero with wordmark, `CLOTHING · MENSWEAR · EST. 2025`, `WEAR THE VIBES`, side editorial lines, cropped product-artwork hero accent, 4 arched collection cards, new arrivals, best sellers, philosophy, lookbook strip, newsletter wired to real Supabase-backed `/api/newsletter` or hidden if unconfigured).
   - Add `/collections` (`Collections.tsx`), redesign `Shop.tsx`, `ProductDetails.tsx` (front→back→details gallery, thumbnails, click-to-zoom modal, hidden placeholder rows, proper 404 for invalid slug), `About.tsx`, `Contact.tsx` (`mailto:` + honest fallback, no fake success), `Faq.tsx`, `Lookbook.tsx`, `PolicyPages.tsx`, `TermsAndConditions.tsx`, `NotFound.tsx` (reference 404).
   - Restyle `Cart.tsx`, `Checkout.tsx` (remove `handleDemoOrder` and `is_demo`; COD works even when Razorpay is disabled), `Account.tsx`, `Login.tsx`, `Register.tsx`, `TrackOrder.tsx`, `Invoice.tsx`, `AdminOrders.tsx`.
   - Add `React.lazy` + `Suspense` route splitting in `src/App.tsx`.
   - Commit checkpoint.

4. **Phase 5 — Shopify-Ready Architecture (Disabled Behind Feature Flag)**:
   - Implement `src/services/shopify/` (`types.ts`, `client.ts`, `queries.ts`, `cart.ts`, `mappers.ts`) using Storefront API (`VITE_SHOPIFY_STORE_DOMAIN`, `VITE_SHOPIFY_STOREFRONT_TOKEN`, `VITE_SHOPIFY_API_VERSION`, `VITE_COMMERCE_PROVIDER` defaulting to `local`).
   - Implement `CommerceProvider` abstraction (`src/context/CommerceContext.tsx`) with loading, error, empty, and config-error states.
   - Verify `vercel.json` CSP and write `SHOPIFY_SETUP.md`, update `.env.example` and `SECURITY.md`.
   - Commit checkpoint.

5. **Phase 6 — Testing, Verification, & Packaging**:
   - Run `npm ci`, `npm run build`, `npm audit`, and strict `tsc` check on `api/**/*.ts`.
   - Add Vitest + unit tests for `calculateServerOrderTotals`, `verifyRazorpaySignature`, `verifyRazorpayWebhookSignature`, `validateAddress`, `newOrderNumber` uniqueness, and `rateLimit`.
   - Run `npm run dev` and manually verify all routes and breakpoints (375px mobile, tablet, desktop) + console CSP check via browser.
   - Update `CHANGELOG.md`, `SECURITY.md`, `.env.example`, and create clean deliverable ZIP (excluding `.env`, `.git`, `node_modules`, `dist`).
   - Commit final state and produce honest final report.
