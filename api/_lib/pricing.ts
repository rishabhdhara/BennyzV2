import crypto from 'node:crypto';
import { CATALOG_PRICES_INR } from './pricing.generated.js';

export { CATALOG_PRICES_INR };

export interface ServerOrderItemInput {
  productId: string;
  size: string;
  colorCode?: string;
  quantity: number;
}

const MAX_LINES = 10;
const MAX_QTY_PER_LINE = 10;
const MAX_TOTAL_QTY = 20;
const VALID_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
const FREE_SHIPPING_THRESHOLD_INR = 1998;
const STANDARD_SHIPPING_FEE_INR = 99;

const PROMO_CODES: Record<string, number> = {
  EVERYDAY10: 10,
  BENNYZ10: 10,
};

export interface CalculatedOrderTotals {
  subtotal: number;
  discount: number;
  shippingFee: number;
  gstRatePercent: number;
  taxableAmount: number;
  taxAmount: number;
  total: number;
  amountInPaise: number;
  validatedItems: Array<{
    productId: string;
    name: string;
    size: string;
    colorCode: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
}

export function calculateServerOrderTotals(
  items: ServerOrderItemInput[],
  discountCode?: string
): CalculatedOrderTotals {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Order must contain at least one item.');
  }

  if (items.length > MAX_LINES) throw new Error('Too many different items in one order.');
  const validatedItems = items.map((item) => {
    const product = CATALOG_PRICES_INR[item.productId];
    if (!product) {
      throw new Error(`Unknown product ID: ${item.productId}`);
    }
    const qty = Math.floor(Number(item.quantity));
    if (!Number.isFinite(qty) || qty < 1 || qty > MAX_QTY_PER_LINE) {
      throw new Error(`Invalid quantity for ${product.name}`);
    }
    const size = String(item.size || '').toUpperCase();
    if (!VALID_SIZES.includes(size)) {
      throw new Error(`Invalid size for ${product.name}`);
    }
    const colorCode = String(item.colorCode || '').toUpperCase();
    if (colorCode && !/^[A-Z]{2,4}$/.test(colorCode)) {
      throw new Error(`Invalid colour for ${product.name}`);
    }

    return {
      productId: item.productId,
      name: product.name,
      size,
      colorCode,
      quantity: qty,
      unitPrice: product.price,
      lineTotal: product.price * qty,
    };
  });

  if (validatedItems.reduce((n, i) => n + i.quantity, 0) > MAX_TOTAL_QTY) {
    throw new Error('Too many items in one order. Please contact us for bulk orders.');
  }
  const subtotal = validatedItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const normalizedCode = (discountCode || '').trim().toUpperCase();
  const discountPercent = PROMO_CODES[normalizedCode] || 0;
  const discount = Math.round((subtotal * discountPercent) / 100);
  const afterDiscount = Math.max(0, subtotal - discount);
  const shippingFee = afterDiscount >= FREE_SHIPPING_THRESHOLD_INR ? 0 : STANDARD_SHIPPING_FEE_INR;
  const total = afterDiscount + shippingFee;

  // Tax-inclusive reverse calculation on total payable
  const rawGst = Number(process.env.GST_RATE_PERCENT ?? 5);
  const gstRatePercent = Number.isFinite(rawGst) && rawGst >= 0 && rawGst <= 28 ? rawGst : 5;
  const taxableAmount = Number((total / (1 + gstRatePercent / 100)).toFixed(2));
  const taxAmount = Number((total - taxableAmount).toFixed(2));

  return {
    subtotal,
    discount,
    shippingFee,
    gstRatePercent,
    taxableAmount,
    taxAmount,
    total,
    amountInPaise: total * 100,
    validatedItems,
  };
}

export function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string
): boolean {
  if (!orderId || !paymentId || !signature || !secret) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(signature, 'utf8');
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signature: string,
  webhookSecret: string
): boolean {
  if (!rawBody || !signature || !webhookSecret) return false;
  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(signature, 'utf8');
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export function generateInvoiceNumber(orderNumber: string): string {
  const year = new Date().getFullYear();
  const suffix = orderNumber.replace(/[^A-Z0-9]/gi, '').slice(-6) || Date.now().toString().slice(-6);
  return `INV-BZ-${year}-${suffix}`;
}
