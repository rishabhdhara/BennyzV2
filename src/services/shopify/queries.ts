import { getShopifyPublicConfig, ShopifyClientError, shopifyStorefrontFetch } from './client';
import type { ShopifyCollectionNode, ShopifyProductNode } from './types';

export interface ShopifyConnectionTestResult {
  ok: boolean;
  storeDomain: string;
  apiVersion: string;
  shopName?: string;
  primaryDomain?: string;
  currencyCode?: string;
  productCount?: number;
  productHandles?: string[];
  error?: string;
  errorCode?: ShopifyClientError['code'];
}

export const SHOP_CONNECTION_TEST_QUERY = `
  query ShopifyConnectionTest {
    shop {
      name
      primaryDomain {
        url
      }
      paymentSettings {
        currencyCode
      }
    }
    products(first: 10) {
      edges {
        node {
          id
          handle
          title
        }
      }
    }
  }
`;

export async function testShopifyConnection(): Promise<ShopifyConnectionTestResult> {
  const cfg = getShopifyPublicConfig();
  try {
    const data = await shopifyStorefrontFetch<{
      shop: {
        name: string;
        primaryDomain?: { url?: string } | null;
        paymentSettings?: { currencyCode?: string } | null;
      };
      products: {
        edges: Array<{ node: { id: string; handle: string; title: string } }>;
      };
    }>(SHOP_CONNECTION_TEST_QUERY);

    const handles = data.products.edges.map((e) => e.node.handle);
    return {
      ok: true,
      storeDomain: cfg.storeDomain,
      apiVersion: cfg.apiVersion,
      shopName: data.shop.name,
      primaryDomain: data.shop.primaryDomain?.url,
      currencyCode: data.shop.paymentSettings?.currencyCode,
      productCount: handles.length,
      productHandles: handles,
    };
  } catch (err) {
    if (err instanceof ShopifyClientError) {
      return {
        ok: false,
        storeDomain: cfg.storeDomain,
        apiVersion: cfg.apiVersion,
        error: err.message,
        errorCode: err.code,
      };
    }
    return {
      ok: false,
      storeDomain: cfg.storeDomain,
      apiVersion: cfg.apiVersion,
      error: err instanceof Error ? err.message : 'Unknown connection error.',
    };
  }
}

const PRODUCT_FRAGMENT = `
  fragment ProductFields on Product {
    id
    handle
    title
    description
    descriptionHtml
    productType
    tags
    collections(first: 4) {
      edges {
        node {
          handle
          title
        }
      }
    }
    images(first: 10) {
      edges {
        node {
          url
          altText
          width
          height
        }
      }
    }
    variants(first: 25) {
      edges {
        node {
          id
          title
          sku
          availableForSale
          price {
            amount
            currencyCode
          }
          selectedOptions {
            name
            value
          }
        }
      }
    }
  }
`;

export const PRODUCTS_QUERY = `
  ${PRODUCT_FRAGMENT}
  query GetProducts($first: Int = 20) {
    products(first: $first) {
      edges {
        node {
          ...ProductFields
        }
      }
    }
  }
`;

export const PRODUCT_BY_HANDLE_QUERY = `
  ${PRODUCT_FRAGMENT}
  query GetProductByHandle($handle: String!) {
    product(handle: $handle) {
      ...ProductFields
    }
  }
`;

export const COLLECTIONS_QUERY = `
  ${PRODUCT_FRAGMENT}
  query GetCollections($first: Int = 10) {
    collections(first: $first) {
      edges {
        node {
          id
          handle
          title
          description
          image {
            url
            altText
            width
            height
          }
          products(first: 12) {
            edges {
              node {
                ...ProductFields
              }
            }
          }
        }
      }
    }
  }
`;

export async function fetchShopifyProducts(first = 20): Promise<ShopifyProductNode[]> {
  const data = await shopifyStorefrontFetch<{
    products: { edges: Array<{ node: ShopifyProductNode }> };
  }>(PRODUCTS_QUERY, { first });
  return data.products.edges.map((e) => e.node);
}

export async function fetchShopifyProductByHandle(
  handle: string
): Promise<ShopifyProductNode | null> {
  const data = await shopifyStorefrontFetch<{ product: ShopifyProductNode | null }>(
    PRODUCT_BY_HANDLE_QUERY,
    { handle }
  );
  return data.product;
}

export async function fetchShopifyCollections(first = 10): Promise<ShopifyCollectionNode[]> {
  const data = await shopifyStorefrontFetch<{
    collections: { edges: Array<{ node: ShopifyCollectionNode }> };
  }>(COLLECTIONS_QUERY, { first });
  return data.collections.edges.map((e) => e.node);
}
