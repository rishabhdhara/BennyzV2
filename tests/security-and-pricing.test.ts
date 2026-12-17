import crypto from 'node:crypto';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  CATALOG_PRICES_INR,
  calculateServerOrderTotals,
  verifyRazorpaySignature,
  verifyRazorpayWebhookSignature,
} from '../api/_lib/pricing';
import {
  newOrderNumber,
  rateLimit,
  validateAddress,
} from '../api/_lib/security';
import { CATALOG_CONFIG } from '../src/data/catalog.config';

describe('Server catalog single-source sync', () => {
  it('matches CATALOG_CONFIG IDs, names, and INR prices', () => {
    expect(Object.keys(CATALOG_PRICES_INR).sort()).toEqual(
      CATALOG_CONFIG.map((c) => c.id).sort()
    );
    for (const item of CATALOG_CONFIG) {
      expect(CATALOG_PRICES_INR[item.id]).toEqual({
        name: item.name,
        price: item.priceInr,
      });
    }
  });
});

describe('calculateServerOrderTotals', () => {
  it('computes subtotal, free shipping threshold, and inclusive GST for valid items', () => {
    const res = calculateServerOrderTotals([
      { productId: 'time-moves-forest', size: 'L', colorCode: 'FGR', quantity: 1 },
    ]);
    expect(res.subtotal).toBe(1799);
    expect(res.discount).toBe(0);
    expect(res.shippingFee).toBe(99); // < 1999
    expect(res.total).toBe(1898);
    expect(res.amountInPaise).toBe(189800);
    expect(res.taxableAmount + res.taxAmount).toBeCloseTo(res.total, 2);
  });

  it('unlocks free shipping when after-discount total >= 1999', () => {
    const res = calculateServerOrderTotals([
      { productId: 'time-moves-forest', size: 'M', colorCode: 'FGR', quantity: 2 },
    ]);
    expect(res.subtotal).toBe(3598);
    expect(res.shippingFee).toBe(0);
    expect(res.total).toBe(3598);
  });

  it('applies valid promo codes and ignores unknown ones', () => {
    const withPromo = calculateServerOrderTotals(
      [{ productId: 'bollywood-black', size: 'XL', quantity: 1 }],
      'everyday10'
    );
    expect(withPromo.discount).toBe(180); // 10% of 1799 rounded
    expect(withPromo.shippingFee).toBe(99);
    expect(withPromo.total).toBe(1799 - 180 + 99);

    const badPromo = calculateServerOrderTotals(
      [{ productId: 'bollywood-black', size: 'XL', quantity: 1 }],
      'FAKE99'
    );
    expect(badPromo.discount).toBe(0);
  });

  it('rejects unknown or legacy product IDs', () => {
    expect(() =>
      calculateServerOrderTotals([{ productId: 'bennyz-001', size: 'M', quantity: 1 }])
    ).toThrow(/Unknown product ID/i);
    expect(() =>
      calculateServerOrderTotals([{ productId: 'does-not-exist', size: 'M', quantity: 1 }])
    ).toThrow(/Unknown product ID/i);
  });

  it('rejects bad sizes (including XS, XXXL, empty)', () => {
    for (const badSize of ['XS', 'XXXL', '', '42']) {
      expect(() =>
        calculateServerOrderTotals([{ productId: 'sunday-ivory', size: badSize, quantity: 1 }])
      ).toThrow(/Invalid size/i);
    }
  });

  it('enforces line, per-line quantity, and total quantity limits', () => {
    expect(() => calculateServerOrderTotals([])).toThrow(/at least one item/i);

    const elevenLines = Array.from({ length: 11 }, () => ({
      productId: 'time-moves-forest',
      size: 'M',
      quantity: 1,
    }));
    expect(() => calculateServerOrderTotals(elevenLines)).toThrow(/Too many different items/i);

    expect(() =>
      calculateServerOrderTotals([{ productId: 'time-moves-forest', size: 'M', quantity: 11 }])
    ).toThrow(/Invalid quantity/i);

    expect(() =>
      calculateServerOrderTotals([
        { productId: 'time-moves-forest', size: 'S', quantity: 7 },
        { productId: 'cool-blue-floral', size: 'M', quantity: 7 },
        { productId: 'bollywood-black', size: 'L', quantity: 7 },
      ])
    ).toThrow(/Too many items/i);
  });
});

describe('verifyRazorpaySignature', () => {
  const secret = 'rzp_test_secret_12345';

  it('returns true for a valid HMAC-SHA256 signature and false on tampering', () => {
    const orderId = 'order_ABC123';
    const paymentId = 'pay_XYZ789';
    const validSig = crypto
      .createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    expect(verifyRazorpaySignature(orderId, paymentId, validSig, secret)).toBe(true);
    expect(verifyRazorpaySignature('order_TAMPERED', paymentId, validSig, secret)).toBe(false);
    expect(verifyRazorpaySignature(orderId, 'pay_TAMPERED', validSig, secret)).toBe(false);
    expect(verifyRazorpaySignature(orderId, paymentId, '0000', secret)).toBe(false);
    expect(verifyRazorpaySignature(orderId, paymentId, validSig, '')).toBe(false);
  });
});

describe('verifyRazorpayWebhookSignature', () => {
  const webhookSecret = 'whsec_test_secret_987';

  it('verifies against the exact raw body bytes and rejects re-formatted JSON', () => {
    const rawBody = '{"event":"payment.captured","payload":{"payment":{"entity":{"id":"pay_1"}}}}';
    const sig = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');

    expect(verifyRazorpayWebhookSignature(rawBody, sig, webhookSecret)).toBe(true);

    // Re-serializing with spaces alters raw bytes and MUST fail signature verification
    const prettyBody = JSON.stringify(JSON.parse(rawBody), null, 2);
    expect(verifyRazorpayWebhookSignature(prettyBody, sig, webhookSecret)).toBe(false);
    expect(verifyRazorpayWebhookSignature(rawBody, 'bad_sig', webhookSecret)).toBe(false);
    expect(verifyRazorpayWebhookSignature('', sig, webhookSecret)).toBe(false);
  });
});

describe('validateAddress', () => {
  it('normalizes phone and valid Indian address fields', () => {
    const clean = validateAddress({
      fullName: '  Aarav Mehta  ',
      email: 'AARAV@EXAMPLE.COM ',
      phone: '+91 98765-43210',
      street: '14 Linking Road, Bandra West',
      apartment: 'Suite 3B',
      city: 'Mumbai',
      state: 'Maharashtra',
      pinCode: '400050',
    });

    expect(clean.fullName).toBe('Aarav Mehta');
    expect(clean.email).toBe('aarav@example.com');
    expect(clean.phone).toBe('9876543210');
    expect(clean.pinCode).toBe('400050');
  });

  it('rejects invalid phone numbers, PIN codes, emails, and short streets', () => {
    const base = {
      fullName: 'Aarav Mehta',
      email: 'aarav@example.com',
      phone: '9876543210',
      street: '14 Linking Road',
      city: 'Mumbai',
      state: 'Maharashtra',
      pinCode: '400050',
    };

    expect(() => validateAddress({ ...base, phone: '1234567890' })).toThrow(/mobile/i);
    expect(() => validateAddress({ ...base, phone: '98765' })).toThrow(/mobile/i);
    expect(() => validateAddress({ ...base, pinCode: '000050' })).toThrow(/PIN/i);
    expect(() => validateAddress({ ...base, pinCode: '4000' })).toThrow(/PIN/i);
    expect(() => validateAddress({ ...base, email: 'not-an-email' })).toThrow(/email/i);
    expect(() => validateAddress({ ...base, street: 'Hi' })).toThrow(/street/i);
  });
});

describe('newOrderNumber', () => {
  it('generates unguessable unique order numbers with unambiguous characters', () => {
    const set = new Set<string>();
    for (let i = 0; i < 1000; i++) {
      const num = newOrderNumber('BZ');
      expect(num).toMatch(/^BZ-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{10}$/);
      set.add(num);
    }
    expect(set.size).toBe(1000);
  });
});

describe('rateLimit', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('enforces limit within window and resets after window expires', () => {
    const key = `test-key-${Math.random()}`;
    expect(rateLimit(key, 3, 10_000)).toBe(true);
    expect(rateLimit(key, 3, 10_000)).toBe(true);
    expect(rateLimit(key, 3, 10_000)).toBe(true);
    expect(rateLimit(key, 3, 10_000)).toBe(false);

    vi.advanceTimersByTime(10_001);
    expect(rateLimit(key, 3, 10_000)).toBe(true);
  });
});
