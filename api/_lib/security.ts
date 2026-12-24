import crypto from 'node:crypto';

/** Minimal request/response shapes used by the Vercel Node functions. */
export interface ApiRequest {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  query?: Record<string, string | string[] | undefined>;
  body?: any;
  socket?: { remoteAddress?: string };
  on?: (event: string, cb: (...args: any[]) => void) => void;
}
export interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
  setHeader?: (name: string, value: string) => void;
}

export const headerValue = (req: ApiRequest, name: string): string => {
  const raw = req.headers?.[name.toLowerCase()];
  return (Array.isArray(raw) ? raw[0] : raw || '').toString();
};

export const getClientIp = (req: ApiRequest): string => {
  const vercelIp = headerValue(req, 'x-vercel-forwarded-for').split(',')[0]?.trim();
  if (vercelIp) return vercelIp;
  const realIp = headerValue(req, 'x-real-ip').trim();
  if (realIp) return realIp;
  const fwd = headerValue(req, 'x-forwarded-for').split(',')[0]?.trim();
  return fwd || req.socket?.remoteAddress || 'unknown';
};

/**
 * Best-effort in-memory rate limiter.
 * NOTE: serverless instances do not share memory, so this only slows down
 * casual abuse. For real protection use Upstash/Vercel KV or Vercel Firewall
 * rate-limit rules (documented in SECURITY.md).
 */
const buckets = new Map<string, { count: number; resetAt: number }>();
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (v.resetAt < now) buckets.delete(k);
  }
  const b = buckets.get(key);
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  b.count += 1;
  return b.count <= limit;
}

/** Read the exact raw request body (needed for webhook signature checks). */
export function readRawBody(req: ApiRequest): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on?.('data', (c: Buffer) => {
      size += c.length;
      if (size > 512 * 1024) reject(new Error('Payload too large'));
      chunks.push(Buffer.from(c));
    });
    req.on?.('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on?.('error', reject);
  });
}

export const cleanText = (v: unknown, max = 200): string =>
  String(v ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, max);

export const isEmail = (v: string) => v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
export const isPhone10 = (v: string) => /^[6-9]\d{9}$/.test(v);
export const isPin6 = (v: string) => /^[1-9]\d{5}$/.test(v);
export const isGstin = (v: string) => v === '' || /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v);

export interface CleanAddress {
  fullName: string;
  email: string;
  phone: string;
  street: string;
  apartment: string;
  city: string;
  state: string;
  pinCode: string;
}

/** Strictly validate + normalise a shipping address. Throws on invalid input. */
export function validateAddress(input: any): CleanAddress {
  const a = {
    fullName: cleanText(input?.fullName, 80),
    email: cleanText(input?.email, 254).toLowerCase(),
    phone: String(input?.phone ?? '').replace(/\D/g, '').slice(-10),
    street: cleanText(input?.street, 200),
    apartment: cleanText(input?.apartment, 100),
    city: cleanText(input?.city, 80),
    state: cleanText(input?.state, 80),
    pinCode: String(input?.pinCode ?? '').replace(/\D/g, ''),
  };
  if (a.fullName.length < 2) throw new Error('Please enter your full name.');
  if (!isEmail(a.email)) throw new Error('Please enter a valid email address.');
  if (!isPhone10(a.phone)) throw new Error('Please enter a valid 10-digit mobile number.');
  if (a.street.length < 5) throw new Error('Please enter your street address.');
  if (a.city.length < 2 || a.state.length < 2) throw new Error('Please enter your city and state.');
  if (!isPin6(a.pinCode)) throw new Error('Please enter a valid 6-digit PIN code.');
  return a;
}

/** Unguessable order number: BZ-XXXXXXXXXX (no ambiguous characters). */
export function newOrderNumber(prefix = 'BZ'): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(10);
  let s = '';
  for (const b of bytes) s += alphabet[b % alphabet.length];
  return `${prefix}-${s}`;
}

export const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');

export const safeEqual = (a: string, b: string): boolean => {
  const x = Buffer.from(a, 'utf8');
  const y = Buffer.from(b, 'utf8');
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

export const maskName = (n: string) =>
  n
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0] + '*'.repeat(Math.max(1, p.length - 1)))
    .join(' ');
