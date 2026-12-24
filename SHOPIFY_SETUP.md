# BENNYZ — Shopify Headless Storefront Setup Guide

This storefront includes a dormant Shopify Storefront API integration (`src/services/shopify/`) behind a feature flag (`VITE_COMMERCE_PROVIDER=local`). Keep the provider set to `local` until every step below is completed and verified with a test order.

---

## 1. Create the Shopify Store & Currency
1. Create a Shopify store (e.g. `bennyz-india.myshopify.com`) and set Store Currency to **INR (₹)** in **Settings → Store details**.
2. Configure India shipping rates (e.g., Free shipping ₹1,998+, ₹99 standard below ₹1,998) in **Settings → Shipping and delivery**.

## 2. Create the 4 Products & Variants
In **Shopify Admin → Products**, add the four products using the exact handles and images from `public/images/products/`:

| Handle (`slug`) | Title | Product Type / Collection | Colour | Sizes (Variants) | Price (INR) | Images (Front, Back, Details) |
|---|---|---|---|---|---|---|
| `time-moves-forest` | Time Moves Forest Green Tee | `PREMIUM` | Forest Green | `S`, `M`, `L`, `XL`, `XXL` | ₹1,799 | `time-moves-forest-front.webp`, `…-back.webp`, `…-detail-1/2/3.webp` |
| `cool-blue-floral` | Cool Blue Floral Tee | `SOFT` | Sky Blue | `S`, `M`, `L`, `XL`, `XXL` | Confirm before launch | `cool-blue-floral-front.webp`, `…-back.webp` |
| `bollywood-black` | Vintage Bollywood Black Tee | `VINTAGE` | Black | `S`, `M`, `L`, `XL`, `XXL` | Confirm before launch | `bollywood-black-front.webp`, `…-back.webp`, `…-detail-1/2.webp` |
| `sunday-ivory` | Sunday Ivory Tee | `OLD SCHOOL` | Ivory | `S`, `M`, `L`, `XL`, `XXL` | Confirm before launch | `sunday-ivory-front.webp`, `…-back.webp`, `…-detail-1/2/3.webp` |

- Create two options per product (`Size`: `S, M, L, XL, XXL` and `Color`: the product's colour) so `mappers.ts` maps variants cleanly.
- Tag new drops with `new` and featured items with `bestseller` if you want them surfaced in **New Arrivals** / **Best Sellers**.
- Create manual or automated collections named `PREMIUM`, `SOFT`, `VINTAGE`, and `OLD SCHOOL`.

## 3. Create a Headless / Storefront API App
1. In **Shopify Admin → Sales channels**, install **Headless** (or create a custom app in **Settings → Apps and sales channels → Develop apps**).
2. Enable **Storefront API** access (**never** expose an Admin API access token to the browser or any `VITE_` variable).
3. Grant only the required public Storefront API scopes:
   - `unauthenticated_read_product_listings`
   - `unauthenticated_read_product_inventory`
   - `unauthenticated_write_checkouts`
   - `unauthenticated_read_checkouts`
   - `unauthenticated_write_customers` *(only if you later migrate customer login to Shopify Customer Accounts)*
4. Copy the **Storefront API public access token** and your store domain (`your-store.myshopify.com`).

## 4. Environment Variables (Local `.env` & Vercel)
Set these variables in **Vercel → Project Settings → Environment Variables** (and in your local `.env` for `vercel dev`, never committed to git):

| Variable | Visibility | Example / Value |
|---|---|---|
| `VITE_COMMERCE_PROVIDER` | Public (Client) | `local` (switch to `shopify` when ready) |
| `VITE_SHOPIFY_STORE_DOMAIN` | Public (Client) | `your-store.myshopify.com` |
| `VITE_SHOPIFY_STOREFRONT_PUBLIC_TOKEN` | Public (Client) | Storefront API public access token |
| `VITE_SHOPIFY_API_VERSION` | Public (Client) | `2026-10` |

## 5. Custom Checkout Domain & CSP (`vercel.json`)
`vercel.json` already allows `https://cdn.shopify.com` in `img-src`, and `https://*.myshopify.com` in `connect-src` and `form-action`.  
If you configure a custom Shopify checkout domain (for example `checkout.bennyz.in`):
1. Open `vercel.json`.
2. Add `https://checkout.bennyz.in` to both `connect-src` and `form-action` in the `Content-Security-Policy` header.
3. Deploy and verify in browser DevTools that zero CSP violations occur during checkout redirect.

## 6. Switching Live & Testing with a Shopify Test Order
1. Enable Shopify's **Bogus Gateway** (or Shopify Payments test mode) in **Settings → Payments**.
2. Set `VITE_COMMERCE_PROVIDER=shopify` in Vercel Preview (or local `.env`) and redeploy.
3. Open the storefront, browse `/shop` and `/product/time-moves-forest`, add a size `L` tee to the bag, and click **Proceed to Checkout**.
4. Verify the browser redirects to Shopify's `checkoutUrl`, complete a test order, and confirm the order appears in **Shopify Admin → Orders**.

## 7. Retiring Legacy Razorpay & Supabase Order Code (ONLY AFTER Shopify Checkout Is Verified)
**Do NOT delete the Razorpay/COD backend or Supabase order tables until end-to-end Shopify checkout is verified in production.** Once Shopify checkout is live and verified:
- **API functions safe to remove:** `api/create-order.ts`, `api/verify-payment.ts`, `api/razorpay-webhook.ts`, `api/cod-order.ts`, `api/payment-config.ts`, `api/track-order.ts`, `api/admin-orders.ts`, `api/_lib/finalize.ts`, `api/_lib/pricing.ts`, `api/_lib/pricing.generated.ts`, `api/_lib/razorpay.ts`. (Keep `api/newsletter.ts` and `api/_lib/security.ts` / `api/_lib/supabaseAdmin.ts` if newsletter/auth stays on Supabase.)
- **Frontend routes/files safe to retire or redirect to Shopify:** `src/pages/Checkout.tsx`, `src/pages/AdminOrders.tsx`, `src/utils/razorpay.ts`, `src/data/catalog.config.ts` (once Shopify is the sole catalog), `scripts/sync-pricing.mjs`.
- **Supabase tables safe to archive/drop after exporting records:** `payment_intents`, `webhook_events`, `orders`, `order_items`, `admin_users`.
- **Env vars safe to remove:** `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `VITE_RAZORPAY_KEY_ID`, `COD_MAX_TOTAL_INR`, `GST_RATE_PERCENT`.
