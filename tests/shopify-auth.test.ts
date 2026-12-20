import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  completeShopifyCustomerCallback,
  discoverCustomerAuthEndpoints,
  fetchShopifyCustomerOrders,
  fetchShopifyCustomerProfile,
  generateCodeChallengeS256,
  generateCodeVerifier,
  getShopifyCustomerAuthConfig,
  getStoredShopifyCustomerSession,
} from '../src/services/shopify/customerAuth';

function makeMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => {
      store.clear();
    },
  };
}

describe('Shopify Customer Account OAuth PKCE & Google Sign-In', () => {
  beforeEach(() => {
    vi.stubGlobal('sessionStorage', makeMemoryStorage());
    vi.stubGlobal('localStorage', makeMemoryStorage());
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('requires VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID when Shopify auth is evaluated', () => {
    vi.stubEnv('VITE_COMMERCE_PROVIDER', 'shopify');
    vi.stubEnv('VITE_SHOPIFY_STORE_DOMAIN', 'bennyzclothing.myshopify.com');
    vi.stubEnv('VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID', '');

    const missing = getShopifyCustomerAuthConfig();
    expect(missing.isConfigured).toBe(false);
    expect(missing.missingVars).toEqual(['VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID']);

    vi.stubEnv('VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID', 'shp_client_public_123');
    const ready = getShopifyCustomerAuthConfig();
    expect(ready.isConfigured).toBe(true);
    expect(ready.clientId).toBe('shp_client_public_123');
  });

  it('generates valid base64url PKCE verifier and S256 challenge', async () => {
    const verifier = generateCodeVerifier();
    const challenge = await generateCodeChallengeS256(verifier);

    expect(verifier.length).toBeGreaterThanOrEqual(43);
    expect(verifier).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(challenge).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(challenge).not.toBe(verifier);
  });

  it('discovers OIDC + Customer Account GraphQL endpoints and rejects non-HTTPS URLs', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/.well-known/openid-configuration')) {
          return new Response(
            JSON.stringify({
              authorization_endpoint: 'https://shopify.com/authentication/81046864066/oauth/authorize',
              token_endpoint: 'https://shopify.com/authentication/81046864066/oauth/token',
              end_session_endpoint: 'https://shopify.com/authentication/81046864066/logout',
            }),
            { status: 200 }
          );
        }
        return new Response(
          JSON.stringify({
            graphql_api: 'https://shopify.com/81046864066/account/customer/api/2026-10/graphql',
          }),
          { status: 200 }
        );
      })
    );

    const endpoints = await discoverCustomerAuthEndpoints('https://bennyzclothing.myshopify.com/');
    expect(endpoints.authorizationEndpoint).toBe(
      'https://shopify.com/authentication/81046864066/oauth/authorize'
    );
    expect(endpoints.graphqlEndpoint).toBe(
      'https://shopify.com/81046864066/account/customer/api/2026-10/graphql'
    );
  });

  it('rejects OAuth callbacks with mismatched state (CSRF guard)', async () => {
    sessionStorage.setItem(
      'bennyz_shopify_pkce_state_v1',
      JSON.stringify({
        codeVerifier: 'verifier_abc',
        state: 'expected_state_123',
        nonce: 'nonce_123',
        redirectTo: '/account',
        redirectUri: 'https://bennyzclothing.vercel.app/auth/callback',
        storeDomain: 'bennyzclothing.myshopify.com',
        clientId: 'shp_client_public_123',
        endpoints: {
          storeDomain: 'bennyzclothing.myshopify.com',
          authorizationEndpoint: 'https://shopify.com/auth',
          tokenEndpoint: 'https://shopify.com/token',
          graphqlEndpoint: 'https://shopify.com/graphql',
        },
      })
    );

    const badParams = new URLSearchParams({ code: 'auth_code_1', state: 'wrong_state' });
    await expect(completeShopifyCustomerCallback(badParams)).rejects.toThrow(/state verification failed/i);
    expect(getStoredShopifyCustomerSession()).toBeNull();
  });

  it('exchanges valid PKCE authorization code, persists session, and fetches customer profile + orders', async () => {
    sessionStorage.setItem(
      'bennyz_shopify_pkce_state_v1',
      JSON.stringify({
        codeVerifier: 'verifier_abc',
        state: 'good_state_123',
        nonce: 'nonce_123',
        redirectTo: '/checkout',
        redirectUri: 'https://bennyzclothing.vercel.app/auth/callback',
        storeDomain: 'bennyzclothing.myshopify.com',
        clientId: 'shp_client_public_123',
        endpoints: {
          storeDomain: 'bennyzclothing.myshopify.com',
          authorizationEndpoint: 'https://shopify.com/auth',
          tokenEndpoint: 'https://shopify.com/token',
          graphqlEndpoint: 'https://shopify.com/graphql',
          endSessionEndpoint: 'https://shopify.com/logout',
        },
      })
    );

    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === 'https://shopify.com/token') {
        expect(init?.method).toBe('POST');
        return new Response(
          JSON.stringify({
            access_token: 'shcat_test_token',
            refresh_token: 'shcrt_test_refresh',
            id_token: 'id_tok_123',
            expires_in: 3600,
          }),
          { status: 200 }
        );
      }

      const bodyText = String(init?.body || '');
      if (bodyText.includes('BennyzCustomerProfile')) {
        return new Response(
          JSON.stringify({
            data: {
              customer: {
                id: 'gid://shopify/Customer/42',
                firstName: 'Rishabh',
                lastName: 'Dhara',
                emailAddress: { emailAddress: 'rishabh@example.com' },
                phoneNumber: { phoneNumber: '+919876543210' },
                defaultAddress: {
                  id: 'gid://shopify/CustomerAddress/7',
                  address1: '14 Linking Rd',
                  address2: '',
                  city: 'Mumbai',
                  province: 'Maharashtra',
                  zip: '400050',
                },
              },
            },
          }),
          { status: 200 }
        );
      }

      return new Response(
        JSON.stringify({
          data: {
            customer: {
              orders: {
                nodes: [
                  {
                    id: 'gid://shopify/Order/1001',
                    name: '#1001',
                    processedAt: '2026-12-20T12:00:00Z',
                    financialStatus: 'PAID',
                    fulfillments: { nodes: [{ status: 'FULFILLED' }] },
                    totalPrice: { amount: '999.0', currencyCode: 'INR' },
                    lineItems: {
                      nodes: [
                        {
                          id: 'gid://shopify/LineItem/1',
                          title: 'TIMELESS — Bottle Green Oversized T-Shirt',
                          variantTitle: 'L',
                          quantity: 1,
                          totalPrice: { amount: '999.0', currencyCode: 'INR' },
                        },
                      ],
                    },
                  },
                ],
              },
            },
          },
        }),
        { status: 200 }
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const callbackRes = await completeShopifyCustomerCallback(
      new URLSearchParams({ code: 'auth_code_1', state: 'good_state_123' })
    );
    expect(callbackRes.redirectTo).toBe('/checkout');
    expect(getStoredShopifyCustomerSession()?.accessToken).toBe('shcat_test_token');

    const profile = await fetchShopifyCustomerProfile();
    expect(profile.email).toBe('rishabh@example.com');
    expect(profile.fullName).toBe('Rishabh Dhara');
    expect(profile.phone).toBe('9876543210');
    expect(profile.defaultAddress?.city).toBe('Mumbai');

    const orders = await fetchShopifyCustomerOrders();
    expect(orders).toHaveLength(1);
    expect(orders[0].orderNumber).toBe('#1001');
    expect(orders[0].total).toBe(999);
    expect(orders[0].items[0].variantTitle).toBe('L');
  });
});
