import { ShopifyClientError, shopifyStorefrontFetch } from './client';
import type { ShopifyCart, ShopifyUserError } from './types';

const CART_FRAGMENT = `
  fragment CartFields on Cart {
    id
    checkoutUrl
    totalQuantity
    cost {
      subtotalAmount {
        amount
        currencyCode
      }
      totalAmount {
        amount
        currencyCode
      }
    }
    lines(first: 50) {
      edges {
        node {
          id
          quantity
          merchandise {
            ... on ProductVariant {
              id
              title
              selectedOptions {
                name
                value
              }
              price {
                amount
                currencyCode
              }
              product {
                id
                handle
                title
                productType
                tags
                featuredImage {
                  url
                  altText
                  width
                  height
                }
              }
            }
          }
        }
      }
    }
  }
`;

const CART_QUERY = `
  ${CART_FRAGMENT}
  query GetCart($cartId: ID!) {
    cart(id: $cartId) {
      ...CartFields
    }
  }
`;

const CART_CREATE_MUTATION = `
  ${CART_FRAGMENT}
  mutation CartCreate($lines: [CartLineInput!]) {
    cartCreate(input: { lines: $lines }) {
      cart {
        ...CartFields
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const CART_LINES_ADD_MUTATION = `
  ${CART_FRAGMENT}
  mutation CartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
    cartLinesAdd(cartId: $cartId, lines: $lines) {
      cart {
        ...CartFields
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const CART_LINES_UPDATE_MUTATION = `
  ${CART_FRAGMENT}
  mutation CartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
    cartLinesUpdate(cartId: $cartId, lines: $lines) {
      cart {
        ...CartFields
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const CART_LINES_REMOVE_MUTATION = `
  ${CART_FRAGMENT}
  mutation CartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
    cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
      cart {
        ...CartFields
      }
      userErrors {
        field
        message
      }
    }
  }
`;

function unwrapCartResult(
  payload: { cart: ShopifyCart | null; userErrors: ShopifyUserError[] },
  action: string
): ShopifyCart {
  if (payload.userErrors?.length) {
    throw new ShopifyClientError(
      payload.userErrors.map((e) => e.message).join('; '),
      'GRAPHQL'
    );
  }
  if (!payload.cart) {
    throw new ShopifyClientError(`Shopify ${action} returned no cart.`, 'GRAPHQL');
  }
  return payload.cart;
}

export async function getShopifyCart(cartId: string): Promise<ShopifyCart | null> {
  const data = await shopifyStorefrontFetch<{ cart: ShopifyCart | null }>(CART_QUERY, { cartId });
  return data.cart;
}

export async function createShopifyCart(
  lines: Array<{ merchandiseId: string; quantity: number }> = []
): Promise<ShopifyCart> {
  const data = await shopifyStorefrontFetch<{
    cartCreate: { cart: ShopifyCart | null; userErrors: ShopifyUserError[] };
  }>(CART_CREATE_MUTATION, { lines });
  return unwrapCartResult(data.cartCreate, 'cartCreate');
}

export async function addShopifyCartLines(
  cartId: string,
  lines: Array<{ merchandiseId: string; quantity: number }>
): Promise<ShopifyCart> {
  const data = await shopifyStorefrontFetch<{
    cartLinesAdd: { cart: ShopifyCart | null; userErrors: ShopifyUserError[] };
  }>(CART_LINES_ADD_MUTATION, { cartId, lines });
  return unwrapCartResult(data.cartLinesAdd, 'cartLinesAdd');
}

export async function updateShopifyCartLines(
  cartId: string,
  lines: Array<{ id: string; quantity: number; merchandiseId?: string }>
): Promise<ShopifyCart> {
  const data = await shopifyStorefrontFetch<{
    cartLinesUpdate: { cart: ShopifyCart | null; userErrors: ShopifyUserError[] };
  }>(CART_LINES_UPDATE_MUTATION, { cartId, lines });
  return unwrapCartResult(data.cartLinesUpdate, 'cartLinesUpdate');
}

export async function removeShopifyCartLines(
  cartId: string,
  lineIds: string[]
): Promise<ShopifyCart> {
  const data = await shopifyStorefrontFetch<{
    cartLinesRemove: { cart: ShopifyCart | null; userErrors: ShopifyUserError[] };
  }>(CART_LINES_REMOVE_MUTATION, { cartId, lineIds });
  return unwrapCartResult(data.cartLinesRemove, 'cartLinesRemove');
}
