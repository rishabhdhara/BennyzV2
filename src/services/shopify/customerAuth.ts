import type { ShippingAddress } from '../../types';
import { sanitizeRedirectPath } from '../../utils/formatters';

const PKCE_STORAGE_KEY = 'bennyz_shopify_pkce_state_v1';
const SESSION_STORAGE_KEY = 'bennyz_shopify_customer_session_v1';
const DISCOVERY_STORAGE_KEY = 'bennyz_shopify_customer_discovery_v1';
const REQUEST_TIMEOUT_MS = 12000;

export interface ShopifyCustomerAuthConfig {
  isConfigured: boolean;
  storeDomain: string;
  clientId: string;
  apiVersion: string;
  missingVars: string[];
}

export interface DiscoveredEndpoints {
  storeDomain: string;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  endSessionEndpoint?: string;
  graphqlEndpoint: string;
}

export interface ShopifyCustomerSession {
  accessToken: string;
  refreshToken?: string;
  idToken?: string;
  expiresAt: number;
  storeDomain: string;
  clientId: string;
  tokenEndpoint: string;
  graphqlEndpoint: string;
  endSessionEndpoint?: string;
}

export interface ShopifyCustomerProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone: string;
  defaultAddressId?: string;
  defaultAddress: Partial<ShippingAddress> | null;
}

export interface ShopifyCustomerOrderItem {
  id: string;
  title: string;
  variantTitle: string;
  quantity: number;
  lineTotal: number;
  currencyCode: string;
}

export interface ShopifyCustomerOrder {
  id: string;
  orderNumber: string;
  processedAt: string;
  financialStatus: string;
  fulfillmentStatus: string;
  total: number;
  currencyCode: string;
  items: ShopifyCustomerOrderItem[];
}

interface PendingPkceState {
  codeVerifier: string;
  state: string;
  nonce: string;
  redirectTo: string;
  redirectUri: string;
  storeDomain: string;
  clientId: string;
  endpoints: DiscoveredEndpoints;
}

function cleanEnv(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeDomain(raw: string): string {
  return raw.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
}

export function getShopifyCustomerAuthConfig(): ShopifyCustomerAuthConfig {
  const provider =
    cleanEnv(import.meta.env.VITE_COMMERCE_PROVIDER).toLowerCase() === 'shopify'
      ? 'shopify'
      : 'local';
  const storeDomain = normalizeDomain(cleanEnv(import.meta.env.VITE_SHOPIFY_STORE_DOMAIN));
  const clientId = cleanEnv(import.meta.env.VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID);
  const apiVersion = cleanEnv(import.meta.env.VITE_SHOPIFY_API_VERSION) || '2026-10';

  const missingVars: string[] = [];
  if (!storeDomain) missingVars.push('VITE_SHOPIFY_STORE_DOMAIN');
  if (!clientId) missingVars.push('VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID');

  return {
    isConfigured: provider === 'shopify' && missingVars.length === 0,
    storeDomain,
    clientId,
    apiVersion,
    missingVars,
  };
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function generateCodeVerifier(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

export function generateRandomState(byteLength = 24): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

export async function generateCodeChallengeS256(verifier: string): Promise<string> {
  const encoded = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return base64UrlEncode(new Uint8Array(digest));
}

function assertHttpsShopifyUrl(url: string, label: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`Invalid ${label} URL returned by Shopify discovery.`);
  }
  if (parsed.protocol !== 'https:') {
    throw new Error(`Unsafe protocol for ${label}. Expected HTTPS.`);
  }
  return parsed.toString();
}

async function fetchJsonWithTimeout<T>(url: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Shopify authentication request failed (HTTP ${res.status}).`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function discoverCustomerAuthEndpoints(
  storeDomain: string
): Promise<DiscoveredEndpoints> {
  const normalized = normalizeDomain(storeDomain);
  try {
    const cachedRaw = sessionStorage.getItem(DISCOVERY_STORAGE_KEY);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw) as DiscoveredEndpoints;
      if (parsed.storeDomain === normalized && parsed.authorizationEndpoint && parsed.graphqlEndpoint) {
        return parsed;
      }
    }
  } catch {
    // ignore storage read errors
  }

  const [oidc, apiMeta] = await Promise.all([
    fetchJsonWithTimeout<{
      authorization_endpoint?: string;
      token_endpoint?: string;
      end_session_endpoint?: string;
    }>(`https://${normalized}/.well-known/openid-configuration`),
    fetchJsonWithTimeout<{
      graphql_api?: string;
    }>(`https://${normalized}/.well-known/customer-account-api`),
  ]);

  if (!oidc.authorization_endpoint || !oidc.token_endpoint || !apiMeta.graphql_api) {
    throw new Error('Shopify Customer Account discovery endpoints returned incomplete configuration.');
  }

  const endpoints: DiscoveredEndpoints = {
    storeDomain: normalized,
    authorizationEndpoint: assertHttpsShopifyUrl(oidc.authorization_endpoint, 'authorization_endpoint'),
    tokenEndpoint: assertHttpsShopifyUrl(oidc.token_endpoint, 'token_endpoint'),
    endSessionEndpoint: oidc.end_session_endpoint
      ? assertHttpsShopifyUrl(oidc.end_session_endpoint, 'end_session_endpoint')
      : undefined,
    graphqlEndpoint: assertHttpsShopifyUrl(apiMeta.graphql_api, 'graphql_api'),
  };

  try {
    sessionStorage.setItem(DISCOVERY_STORAGE_KEY, JSON.stringify(endpoints));
  } catch {
    // ignore storage write errors
  }

  return endpoints;
}

export function getStoredShopifyCustomerSession(): ShopifyCustomerSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ShopifyCustomerSession;
    if (!parsed?.accessToken || !parsed?.graphqlEndpoint) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearStoredShopifyCustomerSession(): void {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

function saveStoredShopifyCustomerSession(session: ShopifyCustomerSession): void {
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // ignore storage errors
  }
}

export async function startShopifyCustomerLogin(redirectTo = '/account'): Promise<void> {
  const cfg = getShopifyCustomerAuthConfig();
  if (!cfg.isConfigured) {
    throw new Error(
      `Shopify Customer Account login is not configured yet. Missing: ${cfg.missingVars.join(', ')}.`
    );
  }

  const endpoints = await discoverCustomerAuthEndpoints(cfg.storeDomain);
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = await generateCodeChallengeS256(codeVerifier);
  const state = generateRandomState();
  const nonce = generateRandomState(16);
  const redirectUri = `${window.location.origin}/auth/callback`;

  const pending: PendingPkceState = {
    codeVerifier,
    state,
    nonce,
    redirectTo: sanitizeRedirectPath(redirectTo),
    redirectUri,
    storeDomain: cfg.storeDomain,
    clientId: cfg.clientId,
    endpoints,
  };

  sessionStorage.setItem(PKCE_STORAGE_KEY, JSON.stringify(pending));

  const params = new URLSearchParams({
    scope: 'openid email customer-account-api:full',
    client_id: cfg.clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    state,
    nonce,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });

  window.location.assign(`${endpoints.authorizationEndpoint}?${params.toString()}`);
}

interface TokenResponseBody {
  access_token?: string;
  refresh_token?: string;
  id_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

export async function completeShopifyCustomerCallback(
  searchParams: URLSearchParams
): Promise<{ redirectTo: string; session: ShopifyCustomerSession }> {
  const oauthError = searchParams.get('error_description') || searchParams.get('error');
  if (oauthError) {
    throw new Error(oauthError);
  }

  const code = searchParams.get('code');
  const state = searchParams.get('state');
  if (!code || !state) {
    throw new Error('Missing authorization code or state from Shopify sign-in callback.');
  }

  const pendingRaw = sessionStorage.getItem(PKCE_STORAGE_KEY);
  sessionStorage.removeItem(PKCE_STORAGE_KEY);
  if (!pendingRaw) {
    throw new Error('Sign-in session expired or was already consumed. Please try signing in again.');
  }

  const pending = JSON.parse(pendingRaw) as PendingPkceState;
  if (!pending || pending.state !== state) {
    throw new Error('OAuth state verification failed. Please restart sign-in.');
  }

  const res = await fetch(pending.endpoints.tokenEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: pending.clientId,
      redirect_uri: pending.redirectUri,
      code,
      code_verifier: pending.codeVerifier,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as TokenResponseBody;
  if (!res.ok || !data.access_token) {
    throw new Error(
      data.error_description || data.error || `Token exchange failed (HTTP ${res.status}).`
    );
  }

  const expiresInMs = Math.max(60, Number(data.expires_in || 3600)) * 1000;
  const session: ShopifyCustomerSession = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    idToken: data.id_token,
    expiresAt: Date.now() + expiresInMs,
    storeDomain: pending.storeDomain,
    clientId: pending.clientId,
    tokenEndpoint: pending.endpoints.tokenEndpoint,
    graphqlEndpoint: pending.endpoints.graphqlEndpoint,
    endSessionEndpoint: pending.endpoints.endSessionEndpoint,
  };

  saveStoredShopifyCustomerSession(session);
  return { redirectTo: pending.redirectTo || '/account', session };
}

export async function getValidShopifyAccessToken(): Promise<ShopifyCustomerSession | null> {
  const session = getStoredShopifyCustomerSession();
  if (!session) return null;

  // Refresh if token expires within 60 seconds
  if (session.expiresAt > Date.now() + 60_000) {
    return session;
  }

  if (!session.refreshToken) {
    clearStoredShopifyCustomerSession();
    return null;
  }

  try {
    const res = await fetch(session.tokenEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: session.clientId,
        refresh_token: session.refreshToken,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as TokenResponseBody;
    if (!res.ok || !data.access_token) {
      clearStoredShopifyCustomerSession();
      return null;
    }

    const updated: ShopifyCustomerSession = {
      ...session,
      accessToken: data.access_token,
      refreshToken: data.refresh_token || session.refreshToken,
      idToken: data.id_token || session.idToken,
      expiresAt: Date.now() + Math.max(60, Number(data.expires_in || 3600)) * 1000,
    };
    saveStoredShopifyCustomerSession(updated);
    return updated;
  } catch {
    clearStoredShopifyCustomerSession();
    return null;
  }
}

export async function signOutShopifyCustomer(): Promise<void> {
  const session = getStoredShopifyCustomerSession();
  clearStoredShopifyCustomerSession();
  try {
    sessionStorage.removeItem(PKCE_STORAGE_KEY);
  } catch {
    // ignore
  }

  if (session?.endSessionEndpoint && session.idToken) {
    const logoutUrl = new URL(session.endSessionEndpoint);
    logoutUrl.searchParams.set('id_token_hint', session.idToken);
    logoutUrl.searchParams.set('post_logout_redirect_uri', `${window.location.origin}/`);
    window.location.assign(logoutUrl.toString());
  }
}

async function customerGraphqlFetch<T>(
  query: string,
  variables?: Record<string, unknown>
): Promise<T> {
  const session = await getValidShopifyAccessToken();
  if (!session) {
    throw new Error('Your Shopify session has expired. Please sign in again.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(session.graphqlEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: session.accessToken,
      },
      body: JSON.stringify({ query, variables }),
      signal: controller.signal,
    });

    const json = (await res.json().catch(() => ({}))) as {
      data?: T;
      errors?: Array<{ message?: string }>;
    };

    if (!res.ok) {
      if (res.status === 401) {
        clearStoredShopifyCustomerSession();
      }
      throw new Error(`Shopify Customer API error (HTTP ${res.status}).`);
    }

    if (json.errors?.length) {
      throw new Error(json.errors.map((e) => e.message).filter(Boolean).join('; '));
    }

    if (!json.data) {
      throw new Error('Empty response from Shopify Customer Account API.');
    }

    return json.data;
  } finally {
    clearTimeout(timer);
  }
}

const CUSTOMER_PROFILE_QUERY = `
  query BennyzCustomerProfile {
    customer {
      id
      firstName
      lastName
      emailAddress {
        emailAddress
      }
      phoneNumber {
        phoneNumber
      }
      defaultAddress {
        id
        address1
        address2
        city
        province
        zip
        territoryCode
      }
    }
  }
`;

export async function fetchShopifyCustomerProfile(): Promise<ShopifyCustomerProfile> {
  const data = await customerGraphqlFetch<{
    customer: {
      id: string;
      firstName?: string | null;
      lastName?: string | null;
      emailAddress?: { emailAddress?: string | null } | null;
      phoneNumber?: { phoneNumber?: string | null } | null;
      defaultAddress?: {
        id?: string;
        address1?: string | null;
        address2?: string | null;
        city?: string | null;
        province?: string | null;
        zip?: string | null;
      } | null;
    } | null;
  }>(CUSTOMER_PROFILE_QUERY);

  const c = data.customer;
  if (!c) {
    throw new Error('Customer profile could not be retrieved from Shopify.');
  }

  const firstName = (c.firstName || '').trim();
  const lastName = (c.lastName || '').trim();
  const fullName = [firstName, lastName].filter(Boolean).join(' ').trim();
  const rawPhone = (c.phoneNumber?.phoneNumber || '').replace(/^\+91/, '').replace(/\D/g, '');
  const addr = c.defaultAddress;

  return {
    id: c.id,
    email: c.emailAddress?.emailAddress || '',
    firstName,
    lastName,
    fullName,
    phone: rawPhone,
    defaultAddressId: addr?.id,
    defaultAddress: addr
      ? {
          street: addr.address1 || '',
          apartment: addr.address2 || '',
          city: addr.city || '',
          state: addr.province || '',
          pinCode: addr.zip || '',
        }
      : null,
  };
}

const CUSTOMER_UPDATE_MUTATION = `
  mutation BennyzCustomerUpdate($input: CustomerUpdateInput!) {
    customerUpdate(input: $input) {
      userErrors {
        field
        message
      }
    }
  }
`;

const CUSTOMER_ADDRESS_CREATE_MUTATION = `
  mutation BennyzCustomerAddressCreate($address: CustomerAddressInput!, $defaultAddress: Boolean) {
    customerAddressCreate(address: $address, defaultAddress: $defaultAddress) {
      userErrors {
        field
        message
      }
    }
  }
`;

const CUSTOMER_ADDRESS_UPDATE_MUTATION = `
  mutation BennyzCustomerAddressUpdate($addressId: ID!, $address: CustomerAddressInput!, $defaultAddress: Boolean) {
    customerAddressUpdate(addressId: $addressId, address: $address, defaultAddress: $defaultAddress) {
      userErrors {
        field
        message
      }
    }
  }
`;

export async function updateShopifyCustomerProfile(updates: {
  full_name: string;
  phone: string;
  default_address: Partial<ShippingAddress> | null;
}): Promise<ShopifyCustomerProfile> {
  const nameParts = updates.full_name.trim().split(/\s+/).filter(Boolean);
  const firstName = nameParts[0] || '';
  const lastName = nameParts.slice(1).join(' ');

  const nameRes = await customerGraphqlFetch<{
    customerUpdate: { userErrors: Array<{ message: string }> };
  }>(CUSTOMER_UPDATE_MUTATION, {
    input: { firstName, lastName },
  });

  if (nameRes.customerUpdate.userErrors?.length) {
    throw new Error(nameRes.customerUpdate.userErrors.map((e) => e.message).join('; '));
  }

  const current = await fetchShopifyCustomerProfile();
  const addr = updates.default_address;
  const hasAddressInput = Boolean(addr && (addr.street || addr.city || addr.pinCode));

  if (hasAddressInput && addr) {
    const cleanPhone = updates.phone.replace(/\D/g, '');
    const formattedPhone = cleanPhone.length === 10 ? `+91${cleanPhone}` : undefined;
    const addressInput: Record<string, string> = {
      firstName,
      lastName,
      address1: addr.street || '',
      address2: addr.apartment || '',
      city: addr.city || '',
      zip: addr.pinCode || '',
      territoryCode: 'IN',
    };
    if (formattedPhone) {
      addressInput.phoneNumber = formattedPhone;
    }

    if (current.defaultAddressId) {
      const addrRes = await customerGraphqlFetch<{
        customerAddressUpdate: { userErrors: Array<{ message: string }> };
      }>(CUSTOMER_ADDRESS_UPDATE_MUTATION, {
        addressId: current.defaultAddressId,
        address: addressInput,
        defaultAddress: true,
      });
      if (addrRes.customerAddressUpdate.userErrors?.length) {
        throw new Error(addrRes.customerAddressUpdate.userErrors.map((e) => e.message).join('; '));
      }
    } else {
      const addrRes = await customerGraphqlFetch<{
        customerAddressCreate: { userErrors: Array<{ message: string }> };
      }>(CUSTOMER_ADDRESS_CREATE_MUTATION, {
        address: addressInput,
        defaultAddress: true,
      });
      if (addrRes.customerAddressCreate.userErrors?.length) {
        throw new Error(addrRes.customerAddressCreate.userErrors.map((e) => e.message).join('; '));
      }
    }
  }

  return fetchShopifyCustomerProfile();
}

const CUSTOMER_ORDERS_QUERY = `
  query BennyzCustomerOrders {
    customer {
      orders(first: 20, sortKey: PROCESSED_AT, reverse: true) {
        nodes {
          id
          name
          processedAt
          financialStatus
          fulfillments(first: 3) {
            nodes {
              status
            }
          }
          totalPrice {
            amount
            currencyCode
          }
          lineItems(first: 20) {
            nodes {
              id
              title
              variantTitle
              quantity
              totalPrice {
                amount
                currencyCode
              }
            }
          }
        }
      }
    }
  }
`;

export async function fetchShopifyCustomerOrders(): Promise<ShopifyCustomerOrder[]> {
  const data = await customerGraphqlFetch<{
    customer: {
      orders?: {
        nodes: Array<{
          id: string;
          name: string;
          processedAt: string;
          financialStatus?: string | null;
          fulfillments?: { nodes: Array<{ status?: string | null }> } | null;
          totalPrice: { amount: string; currencyCode: string };
          lineItems?: {
            nodes: Array<{
              id: string;
              title: string;
              variantTitle?: string | null;
              quantity: number;
              totalPrice?: { amount: string; currencyCode: string } | null;
            }>;
          } | null;
        }>;
      } | null;
    } | null;
  }>(CUSTOMER_ORDERS_QUERY);

  const nodes = data.customer?.orders?.nodes || [];
  return nodes.map((order) => ({
    id: order.id,
    orderNumber: order.name,
    processedAt: order.processedAt,
    financialStatus: order.financialStatus || 'PENDING',
    fulfillmentStatus: order.fulfillments?.nodes?.[0]?.status || 'UNFULFILLED',
    total: Math.round(Number(order.totalPrice?.amount || 0)),
    currencyCode: order.totalPrice?.currencyCode || 'INR',
    items: (order.lineItems?.nodes || []).map((li) => ({
      id: li.id,
      title: li.title,
      variantTitle: li.variantTitle || '',
      quantity: li.quantity,
      lineTotal: Math.round(Number(li.totalPrice?.amount || 0)),
      currencyCode: li.totalPrice?.currencyCode || 'INR',
    })),
  }));
}
