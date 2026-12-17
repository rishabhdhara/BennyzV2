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
