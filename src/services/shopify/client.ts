import type { CommerceProviderMode } from './types';

export interface ShopifyPublicConfig {
  provider: CommerceProviderMode;
  storeDomain: string;
  storefrontToken: string;
  apiVersion: string;
  isConfigured: boolean;
  missingVars: string[];
}

export class ShopifyClientError extends Error {
  readonly code: 'CONFIG_MISSING' | 'INVALID_CONFIG' | 'NETWORK' | 'TIMEOUT' | 'HTTP' | 'GRAPHQL';
  readonly status?: number;

  constructor(
    message: string,
    code: ShopifyClientError['code'],
    status?: number
  ) {
    super(message);
    this.name = 'ShopifyClientError';
    this.code = code;
    this.status = status;
  }
}

export function getShopifyPublicConfig(): ShopifyPublicConfig {
  const rawProvider = ((import.meta.env.VITE_COMMERCE_PROVIDER as string | undefined) || 'local')
    .trim()
    .toLowerCase();
  const provider: CommerceProviderMode = rawProvider === 'shopify' ? 'shopify' : 'local';

  const storeDomain = ((import.meta.env.VITE_SHOPIFY_STORE_DOMAIN as string | undefined) || '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');

  // Prefer VITE_SHOPIFY_STOREFRONT_PUBLIC_TOKEN; keep VITE_SHOPIFY_STOREFRONT_TOKEN as fallback
  const storefrontToken = (
    (import.meta.env.VITE_SHOPIFY_STOREFRONT_PUBLIC_TOKEN as string | undefined) ||
    (import.meta.env.VITE_SHOPIFY_STOREFRONT_TOKEN as string | undefined) ||
    ''
  ).trim();

  const apiVersion = (
    (import.meta.env.VITE_SHOPIFY_API_VERSION as string | undefined) || ''
  ).trim();

  const missingVars: string[] = [];
  if (!storeDomain) missingVars.push('VITE_SHOPIFY_STORE_DOMAIN');
  if (!storefrontToken) missingVars.push('VITE_SHOPIFY_STOREFRONT_PUBLIC_TOKEN');
  if (!apiVersion) missingVars.push('VITE_SHOPIFY_API_VERSION');

  return {
    provider,
    storeDomain,
    storefrontToken,
    apiVersion,
    isConfigured: missingVars.length === 0,
    missingVars,
  };
}

const DEFAULT_TIMEOUT_MS = 10_000;

function mapHttpErrorMessage(status: number): string {
  if (status === 401 || status === 403) {
    return 'Shopify Storefront token was rejected (401/403). Verify VITE_SHOPIFY_STOREFRONT_PUBLIC_TOKEN and Headless channel scopes.';
  }
  if (status === 404) {
    return 'Shopify Storefront endpoint not found (404). Verify VITE_SHOPIFY_STORE_DOMAIN and VITE_SHOPIFY_API_VERSION.';
  }
  if (status === 429) {
    return 'Shopify Storefront API rate limit reached (429). Please retry shortly.';
  }
  return `Shopify Storefront request failed (${status}).`;
}

export async function shopifyStorefrontFetch<TData>(
  query: string,
  variables: Record<string, unknown> = {},
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<TData> {
  const cfg = getShopifyPublicConfig();
  if (!cfg.isConfigured) {
    throw new ShopifyClientError(
      `Shopify Storefront API is not configured. Missing: ${cfg.missingVars.join(', ')}.`,
      'CONFIG_MISSING'
    );
  }

  if (!/^\d{4}-\d{2}$/.test(cfg.apiVersion)) {
    throw new ShopifyClientError(
      `Invalid VITE_SHOPIFY_API_VERSION "${cfg.apiVersion}". Expected YYYY-MM (e.g. 2026-10).`,
      'INVALID_CONFIG'
    );
  }

  const endpoint = `https://${cfg.storeDomain}/api/${cfg.apiVersion}/graphql.json`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': cfg.storefrontToken,
      },
      body: JSON.stringify({ query, variables }),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new ShopifyClientError(mapHttpErrorMessage(res.status), 'HTTP', res.status);
    }

    const payload = (await res.json()) as {
      data?: TData;
      errors?: Array<{ message: string }>;
    };

    if (payload.errors && payload.errors.length > 0) {
      throw new ShopifyClientError(
        payload.errors.map((e) => e.message).join('; '),
        'GRAPHQL'
      );
    }

    if (!payload.data) {
      throw new ShopifyClientError('Empty response from Shopify Storefront API.', 'GRAPHQL');
    }

    return payload.data;
  } catch (err) {
    if (err instanceof ShopifyClientError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ShopifyClientError('Shopify Storefront request timed out.', 'TIMEOUT');
    }
    throw new ShopifyClientError(
      err instanceof Error ? err.message : 'Unable to reach Shopify Storefront API.',
      'NETWORK'
    );
  } finally {
    clearTimeout(timer);
  }
}
