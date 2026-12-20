import { describe, it, expect, vi, afterEach } from 'vitest';
import { getShopifyPublicConfig, shopifyStorefrontFetch } from '../src/services/shopify/client';
import { testShopifyConnection } from '../src/services/shopify/queries';
import { mapShopifyProductToProduct } from '../src/services/shopify/mappers';
import { COLLECTION_CARDS, LOOKBOOK_LOOKS, resolveCollectionCards, resolveLookbookLooks } from '../src/data/products';

describe('Shopify Storefront client & connection test', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('reports missing variables when public config is empty', () => {
    vi.stubEnv('VITE_COMMERCE_PROVIDER', 'shopify');
    vi.stubEnv('VITE_SHOPIFY_STORE_DOMAIN', '');
    vi.stubEnv('VITE_SHOPIFY_STOREFRONT_PUBLIC_TOKEN', '');
    vi.stubEnv('VITE_SHOPIFY_API_VERSION', '');

    const cfg = getShopifyPublicConfig();
    expect(cfg.provider).toBe('shopify');
    expect(cfg.isConfigured).toBe(false);
    expect(cfg.missingVars).toEqual([
      'VITE_SHOPIFY_STORE_DOMAIN',
      'VITE_SHOPIFY_STOREFRONT_PUBLIC_TOKEN',
      'VITE_SHOPIFY_API_VERSION',
    ]);
  });

  it('prefers VITE_SHOPIFY_STOREFRONT_PUBLIC_TOKEN and normalizes domain', () => {
    vi.stubEnv('VITE_SHOPIFY_STORE_DOMAIN', 'https://bennyzclothing.myshopify.com/');
    vi.stubEnv('VITE_SHOPIFY_STOREFRONT_PUBLIC_TOKEN', 'pub_token_example');
    vi.stubEnv('VITE_SHOPIFY_API_VERSION', '2026-10');

    const cfg = getShopifyPublicConfig();
    expect(cfg.isConfigured).toBe(true);
    expect(cfg.storeDomain).toBe('bennyzclothing.myshopify.com');
    expect(cfg.storefrontToken).toBe('pub_token_example');
    expect(cfg.apiVersion).toBe('2026-10');
  });

  it('rejects invalid API version format cleanly before calling fetch', async () => {
    vi.stubEnv('VITE_SHOPIFY_STORE_DOMAIN', 'bennyzclothing.myshopify.com');
    vi.stubEnv('VITE_SHOPIFY_STOREFRONT_PUBLIC_TOKEN', 'pub_token_example');
    vi.stubEnv('VITE_SHOPIFY_API_VERSION', 'bad-ver');

    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    await expect(shopifyStorefrontFetch('{ shop { name } }')).rejects.toThrow(/Invalid VITE_SHOPIFY_API_VERSION/);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('maps 401/403 and 404 HTTP errors in testShopifyConnection without leaking tokens', async () => {
    vi.stubEnv('VITE_SHOPIFY_STORE_DOMAIN', 'bennyzclothing.myshopify.com');
    vi.stubEnv('VITE_SHOPIFY_STOREFRONT_PUBLIC_TOKEN', 'secret_never_log_me');
    vi.stubEnv('VITE_SHOPIFY_API_VERSION', '2026-10');

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('', { status: 401 }))
    );
    const res401 = await testShopifyConnection();
    expect(res401.ok).toBe(false);
    expect(res401.errorCode).toBe('HTTP');
    expect(res401.error).toContain('401/403');
    expect(res401.error).not.toContain('secret_never_log_me');

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('', { status: 404 }))
    );
    const res404 = await testShopifyConnection();
    expect(res404.ok).toBe(false);
    expect(res404.error).toContain('404');
  });

  it('returns shop metadata and product handles when Storefront GraphQL responds ok', async () => {
    vi.stubEnv('VITE_SHOPIFY_STORE_DOMAIN', 'bennyzclothing.myshopify.com');
    vi.stubEnv('VITE_SHOPIFY_STOREFRONT_PUBLIC_TOKEN', 'pub_token_example');
    vi.stubEnv('VITE_SHOPIFY_API_VERSION', '2026-10');

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            data: {
              shop: {
                name: 'BENNYZ',
                primaryDomain: { url: 'https://bennyzclothing.myshopify.com' },
                paymentSettings: { currencyCode: 'INR' },
              },
              products: {
                edges: [
                  { node: { id: 'gid://shopify/Product/1', handle: 'time-moves-forest', title: 'Time Moves Forest Green Tee' } },
                ],
              },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );

    const res = await testShopifyConnection();
    expect(res.ok).toBe(true);
    expect(res.shopName).toBe('BENNYZ');
    expect(res.currencyCode).toBe('INR');
    expect(res.productCount).toBe(1);
    expect(res.productHandles).toEqual(['time-moves-forest']);
  });

  it('maps Shopify size-only products and infers collection and colour', () => {
    const mapped = mapShopifyProductToProduct({
      id: 'gid://shopify/Product/15873714815170',
      handle: 'bloom-sky-blue-oversized-t-shirt',
      title: 'BLOOM — Sky Blue Oversized T-Shirt',
      description: 'Meet BLOOM by Bennyz.',
      productType: 'Oversized Tshirts',
      tags: ['BLOOM', 'Sky Blue', 'Floral'],
      images: {
        edges: [
          { node: { url: 'https://cdn.shopify.com/front.jpg', altText: null, width: 1000, height: 1500 } },
          { node: { url: 'https://cdn.shopify.com/back.jpg', altText: null, width: 1000, height: 1500 } },
        ],
      },
      variants: {
        edges: [
          {
            node: {
              id: 'gid://shopify/ProductVariant/1',
              title: 'S',
              sku: 'BNZ-BLM-SB-S',
              availableForSale: true,
              price: { amount: '899.0', currencyCode: 'INR' },
              selectedOptions: [{ name: 'Size', value: 'S' }],
            },
          },
          {
            node: {
              id: 'gid://shopify/ProductVariant/2',
              title: 'XL',
              sku: 'BNZ-BLM-SB-XL',
              availableForSale: false,
              price: { amount: '949.0', currencyCode: 'INR' },
              selectedOptions: [{ name: 'Size', value: 'XL' }],
            },
          },
        ],
      },
    });

    expect(mapped.collection).toBe('SOFT');
    expect(mapped.defaultColor.name).toBe('Sky Blue');
    expect(mapped.availableSizes).toEqual(['S', 'XL']);
    expect(mapped.unavailableSizes).toEqual(['XL']);
    expect(mapped.price).toBe(899);
    expect(mapped.shopifyVariantPrices?.['S']).toBe(899);
    expect(mapped.shopifyVariantPrices?.['XL']).toBe(949);
    expect(mapped.shopifyVariantIds?.['S']).toBe('gid://shopify/ProductVariant/1');
  });

  it('assigns each signature tee to its intended collection even when tagged Vintage and showcases front art for Old School', () => {
    const baseVariants = {
      edges: [
        {
          node: {
            id: 'gid://shopify/ProductVariant/10',
            title: 'L',
            sku: 'TEST-L',
            availableForSale: true,
            price: { amount: '1799.0', currencyCode: 'INR' },
            selectedOptions: [{ name: 'Size', value: 'L' }],
          },
        },
      ],
    };

    const timeless = mapShopifyProductToProduct({
      id: '1',
      handle: 'timeless-bottle-green-oversized-t-shirt',
      title: 'TIMELESS — Bottle Green Oversized T-Shirt',
      description: '',
      productType: 'Oversized Tshirts',
      tags: ['TIMELESS', 'Vintage'],
      images: {
        edges: [
          { node: { url: 'https://cdn.shopify.com/TIMELESS.png', altText: null, width: 1024, height: 1536 } },
          { node: { url: 'https://cdn.shopify.com/TIMELESS_BACK.png', altText: null, width: 1024, height: 1536 } },
        ],
      },
      variants: baseVariants,
    });

    const sundayclub = mapShopifyProductToProduct({
      id: '2',
      handle: 'sundayclub-cream-oversized-t-shirt',
      title: 'SUNDAYCLUB — Cream Oversized T-Shirt',
      description: '',
      productType: 'Oversized Tshirts',
      tags: ['SUNDAYCLUB', 'Vintage', 'Retro'],
      images: {
        edges: [
          { node: { url: 'https://cdn.shopify.com/crm.jpg', altText: null, width: 1213, height: 1296 } },
          { node: { url: 'https://cdn.shopify.com/crm2.png', altText: null, width: 1213, height: 1296 } },
        ],
      },
      variants: baseVariants,
    });

    const lastShow = mapShopifyProductToProduct({
      id: '3',
      handle: 'the-last-show-black-oversized-t-shirt',
      title: 'THE LAST SHOW — Black Oversized T-Shirt',
      description: '',
      productType: 'Oversized Tshirts',
      tags: ['THE LAST SHOW', 'BOLLYWOOD', 'Vintage'],
      images: {
        edges: [
          { node: { url: 'https://cdn.shopify.com/s/files/blk.jpg', altText: null, width: 1215, height: 1295 } },
          { node: { url: 'https://cdn.shopify.com/s/files/blk2.jpg', altText: null, width: 1214, height: 1296 } },
        ],
      },
      variants: baseVariants,
    });

    expect(timeless.collection).toBe('PREMIUM');
    expect(sundayclub.collection).toBe('OLD SCHOOL');
    expect(lastShow.collection).toBe('VINTAGE');
    expect(lastShow.images.front.src).toContain('blk2.jpg');
    expect(lastShow.images.back.src).toContain('blk.jpg');

    const cards = resolveCollectionCards(COLLECTION_CARDS, [timeless, sundayclub, lastShow], 'shopify');
    expect(cards.find((c) => c.key === 'PREMIUM')?.image.src).toContain('TIMELESS_BACK.png');
    expect(cards.find((c) => c.key === 'VINTAGE')?.image.src).toContain('blk.jpg');
    expect(cards.find((c) => c.key === 'OLD SCHOOL')?.image.src).toContain('crm.jpg');

    const looks = resolveLookbookLooks(LOOKBOOK_LOOKS, [timeless, sundayclub, lastShow], 'shopify');
    expect(looks.find((l) => l.id === 'look-time-moves')?.image.src).toContain('TIMELESS_BACK.png');
    expect(looks.find((l) => l.id === 'look-bollywood')?.image.src).toContain('blk.jpg');
    expect(looks.find((l) => l.id === 'look-sunday')?.image.src).toContain('crm.jpg');
  });
});
