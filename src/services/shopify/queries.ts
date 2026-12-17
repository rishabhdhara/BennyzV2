import { shopifyStorefrontFetch } from './client';
import type { ShopifyCollectionNode, ShopifyProductNode } from './types';

const PRODUCT_FRAGMENT = `
  fragment ProductFields on Product {
    id
    handle
    title
    description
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
