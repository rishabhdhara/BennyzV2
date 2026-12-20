# BENNYZ — Changelog

All notable changes during the storefront redesign and Shopify-readiness upgrade are recorded here.

## Phase 1 — Audit
- Added `AUDIT.md` mapping all routes, components, API endpoints, duplicate/broken/unused code, legacy 13-product references, and legacy JPG images.

## Phase 2 — Brand System
- Replaced old palette tokens (`brand-canvas`, `brand-surface`, `brand-obsidian`, `brand-forest`, `brand-oxblood`, `brand-copper`, `brand-midnight`, `brand-tobacco`, etc.) in `tailwind.config.js` and `src/styles/index.css` with the new design system tokens:
  - `bg`: `#07180F`
  - `bg-2`: `#102319`
  - `card`: `#14271D`
  - `ivory`: `#E9DCC0`
  - `gold`: `#B69A68`
  - `burgundy`: `#77352F`
  - `muted`: `#B7AE9B`
- Updated `index.html` and `src/styles/index.css` to load `Cormorant Garamond` (headings), `Great Vibes` (script wordmark), `Plus Jakarta Sans` (body/UI), and `IBM Plex Mono` (metadata) from Google Fonts, and replaced old copy ("Built for your everyday.") with **BENNYZ — WEAR THE VIBES** (Est. 2025, Mumbai, India).
- Updated `src/data/siteConfig.ts` and `src/data/termsContent.ts` with `WEAR THE VIBES`, `Mumbai, India`, `Shipping across India`, `[confirm with brand]` spec/size-chart markers, and empty unconfirmed social links.
- Updated `src/components/BennyzLogo.tsx` to render the script wordmark (`Great Vibes`) while keeping `BennyzMonogram` for neck-label crest details.
- Added `src/components/BrandOrnaments.tsx` (`FourPointStar`, `OrnateDivider`, `BotanicalClockFiligree`, `ArchCard`) using pure CSS/SVG treatments.

## Phase 3 — Product Data and Images
- Replaced the 13 legacy products (`bennyz-001` through `bennyz-013`) with the 4 real WebP products from `public/images/products/manifest.json` in `src/data/catalog.config.ts` and `src/data/products.ts`:
  - `time-moves-forest` (Time Moves Forest Green Tee, `PREMIUM`, ₹1,799)
  - `cool-blue-floral` (Cool Blue Floral Tee, `SOFT`, `// TODO confirm price`)
  - `bollywood-black` (Vintage Bollywood Black Tee, `VINTAGE`, `// TODO confirm price`)
  - `sunday-ivory` (Sunday Ivory Tee, `OLD SCHOOL` placeholder, `// TODO confirm price`)
- Added `scripts/sync-pricing.mjs` (`npm run sync:pricing`) to generate `api/_lib/pricing.generated.ts` from `src/data/catalog.config.ts` and updated `api/_lib/pricing.ts` to use the generated single-source map (removing all 13 old IDs) and `S–XXL` sizes.
- Removed `stockCount` usage across `src/types/index.ts`, `src/context/CartContext.tsx`, `src/components/ProductCard.tsx`, and `src/pages/ProductDetails.tsx`; sizes `S–XXL` are selectable without hardcoded inventory counts.
- Added `width`, `height`, `loading="lazy"` (`eager` for primary/LCP images), `decoding="async"`, and descriptive `alt` text on product images.
- Updated `ProductDetails.tsx` to show Front → Back → supplied Detail shots with thumbnails, click-to-zoom lightbox, proper 404 handling for unknown slugs, and hidden unconfirmed specification rows.
- Updated `SizeChartModal.tsx` to withhold unconfirmed placeholder measurements until confirmed with the brand.
- Deleted the 16 obsolete JPG images from `public/images/` (`collection-essentials.jpg`, `collection-forest.jpg`, `collection-midnight.jpg`, `collection-oxblood.jpg`, `collection-vintage.jpg`, `fabric-detail.jpg`, `fit-boxy.jpg`, `fit-oversized.jpg`, `fit-regular.jpg`, `hero-campaign.jpg`, `hero-palette-campaign.jpg`, `lookbook-street.jpg`, `tee-graphic-back.jpg`, `tee-ivory-back.jpg`, `tee-navy-front.jpg`, `tee-sand-graphic.jpg`) after removing every code reference.

## Phase 4 — Pages, Accessibility, SEO, & Performance
- Updated `Header.tsx` (script wordmark left, `Home · Shop · Collections · About · Contact` nav, search, account, live bag count, keyboard-accessible mobile menu) and `Footer.tsx` (`Shipping across India`, Mumbai/Est. 2025 studio info, policy links, omitted unconfirmed social icons).
- Redesigned `Home.tsx` (hero with script wordmark, `CLOTHING · MENSWEAR · EST. 2025`, `WEAR THE VIBES`, side editorial lines, SVG filigree + cropped product-artwork hero detail, 4 arched collection cards, New Arrivals, Best Sellers, Philosophy, Lookbook strip, and real `/api/newsletter` endpoint).
- Created `api/newsletter.ts` and added `newsletter_subscribers` (RLS locked down) to `supabase/migrations_security.sql`.
- Added `/collections` (`Collections.tsx`), redesigned `NotFound.tsx` ("Looks like you took a wrong turn."), updated `About.tsx`, `Contact.tsx` (`mailto:` integration with honest client-side handoff, no fake success message), `Faq.tsx`, `PolicyPages.tsx`, `TermsAndConditions.tsx`, `Lookbook.tsx`, `Shop.tsx`.
- Restyled `Cart.tsx`, `Checkout.tsx`, `Account.tsx`, `Login.tsx`, `Register.tsx`, `TrackOrder.tsx`, `Invoice.tsx`, `AdminOrders.tsx`, `DeliveryChecker.tsx`, and `ToastNotification.tsx` to the new palette tokens.
- Removed `handleDemoOrder` and `is_demo` sessionStorage cache from `Checkout.tsx`, `TrackOrder.tsx`, and `Invoice.tsx`; updated `api/payment-config.ts` to report `cod_only` when Razorpay keys are absent; when Razorpay is not configured, Checkout shows "Online payments are not available yet" and restricts to Cash on Delivery.
- Updated `src/lib/supabase.ts` to read strictly from `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (removed hardcoded fallback URL/key).
- Added per-page SEO (`src/components/Seo.tsx`) and route-level code splitting (`React.lazy` + `Suspense`) in `src/App.tsx`.

## Phase 5 — Shopify-Ready Architecture
- Added `src/services/shopify/` (`types.ts`, `client.ts`, `queries.ts`, `cart.ts`, `mappers.ts`, `index.ts`) implementing Storefront GraphQL queries (`getProducts`, `getProductByHandle`, `getCollections`) and cart mutations (`cartCreate`, `cartLinesAdd`, `cartLinesUpdate`, `cartLinesRemove`, `getCart`) with `AbortController` timeouts and typed error mapping (`ShopifyClientError`).
- Added `src/context/CommerceContext.tsx` (`CommerceProvider` + `useCommerce`) and updated `CartContext.tsx`, `CartDrawer.tsx`, `Cart.tsx`, `Home.tsx`, `Shop.tsx`, `ProductDetails.tsx`, and `QuickSearchModal.tsx` to support `VITE_COMMERCE_PROVIDER=local|shopify` (default `local`, with clear configuration error states when `shopify` is selected without public env vars).
- Updated `.env.example` with `VITE_COMMERCE_PROVIDER`, `VITE_SHOPIFY_STORE_DOMAIN`, `VITE_SHOPIFY_STOREFRONT_TOKEN`, and `VITE_SHOPIFY_API_VERSION`.
- Added `SHOPIFY_SETUP.md` documenting store setup, 4-product variant mapping, Storefront scopes, custom checkout CSP edits, test order verification, and safe retirement checklist for interim Razorpay/Supabase order code.

## Phase 6 — Testing, Verification & Packaging
- Added `vitest` (dev-only) and unit tests in `tests/security-and-pricing.test.ts` covering `calculateServerOrderTotals` (valid totals, free-shipping threshold, promo codes, limits, bad sizes, unknown/legacy IDs), `verifyRazorpaySignature`, `verifyRazorpayWebhookSignature` (raw-body check), `validateAddress`, `newOrderNumber` uniqueness, `rateLimit`, and `CATALOG_CONFIG`↔`CATALOG_PRICES_INR` sync.
- Verified `api/**/*.ts` under strict TypeScript (`tsc --noEmit` with temporary tsconfig).
- Updated `SECURITY.md` with Phase 4–6 remediations and remaining risks.

## Shopify Headless Connection Setup & Verification
- Created local-only `.env.local` (git-ignored via `.gitignore` rule `*.local` / `.env.*`) with `VITE_COMMERCE_PROVIDER=local`, `VITE_SHOPIFY_STORE_DOMAIN`, `VITE_SHOPIFY_STOREFRONT_PUBLIC_TOKEN`, and `VITE_SHOPIFY_API_VERSION`.
- Updated `.env.example` and `SHOPIFY_SETUP.md` to use `VITE_SHOPIFY_STOREFRONT_PUBLIC_TOKEN` placeholder.
- Enhanced `src/services/shopify/client.ts` to prefer `VITE_SHOPIFY_STOREFRONT_PUBLIC_TOKEN` (falling back to `VITE_SHOPIFY_STOREFRONT_TOKEN`), validate `YYYY-MM` API versions, and map HTTP 401/403, 404, and 429 errors without exposing tokens.
- Added `testShopifyConnection()` in `src/services/shopify/queries.ts`, CLI check `scripts/test-shopify-connection.mjs` (`npm run test:shopify`), and unit tests in `tests/shopify-client.test.ts`.





