/**
 * Safe CLI connection check for Shopify Storefront API.
 * Reads `.env.local` (never printing any token/credential to stdout or stderr)
 * and verifies that the Storefront endpoint, API version, and public token respond.
 *
 * Usage: npm run test:shopify
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function parseEnvFile(filePath) {
  const vars = {};
  if (!fs.existsSync(filePath)) return vars;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    vars[key] = val;
  }
  return vars;
}

const env = {
  ...parseEnvFile(path.join(rootDir, '.env')),
  ...parseEnvFile(path.join(rootDir, '.env.local')),
  ...process.env,
};

const domain = (env.VITE_SHOPIFY_STORE_DOMAIN || '')
  .trim()
  .replace(/^https?:\/\//i, '')
  .replace(/\/+$/, '');
const token = (
  env.VITE_SHOPIFY_STOREFRONT_PUBLIC_TOKEN ||
  env.VITE_SHOPIFY_STOREFRONT_TOKEN ||
  ''
).trim();
const apiVersion = (env.VITE_SHOPIFY_API_VERSION || '').trim();

const missing = [];
if (!domain) missing.push('VITE_SHOPIFY_STORE_DOMAIN');
if (!token) missing.push('VITE_SHOPIFY_STOREFRONT_PUBLIC_TOKEN');
if (!apiVersion) missing.push('VITE_SHOPIFY_API_VERSION');

if (missing.length > 0) {
  console.error(`Shopify connection test aborted — missing in .env.local: ${missing.join(', ')}`);
  process.exit(1);
}

const endpoint = `https://${domain}/api/${apiVersion}/graphql.json`;
const query = `
  query ShopifyConnectionTest {
    shop {
      name
      primaryDomain { url }
      paymentSettings { currencyCode }
    }
    products(first: 10) {
      edges {
        node {
          handle
          title
        }
      }
    }
  }
`;

const controller = new AbortController();
const timer = setTimeout(() => controller.abort(), 10_000);

try {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': token,
    },
    body: JSON.stringify({ query }),
    signal: controller.signal,
  });

  if (!res.ok) {
    console.error(`HTTP ${res.status} from ${endpoint}`);
    if (res.status === 401 || res.status === 403) {
      console.error('Check VITE_SHOPIFY_STOREFRONT_PUBLIC_TOKEN and Headless channel scopes.');
    } else if (res.status === 404) {
      console.error('Check VITE_SHOPIFY_STORE_DOMAIN and VITE_SHOPIFY_API_VERSION.');
    }
    process.exit(1);
  }

  const body = await res.json();
  if (body.errors?.length) {
    console.error('GraphQL errors:', body.errors.map((e) => e.message).join('; '));
    process.exit(1);
  }

  const shop = body.data?.shop;
  const products = (body.data?.products?.edges || []).map((e) => `${e.node.handle} (${e.node.title})`);
  console.log('Shopify Storefront connection OK');
  console.log(`Endpoint: ${endpoint}`);
  console.log(`Shop: ${shop?.name || 'unknown'}`);
  console.log(`Primary Domain: ${shop?.primaryDomain?.url || 'unknown'}`);
  console.log(`Currency: ${shop?.paymentSettings?.currencyCode || 'unknown'}`);
  console.log(`Published products (${products.length}): ${products.length ? products.join(', ') : 'none'}`);
} catch (err) {
  console.error('Connection failed:', err instanceof Error ? err.message : String(err));
  process.exit(1);
} finally {
  clearTimeout(timer);
}
