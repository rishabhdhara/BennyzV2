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

