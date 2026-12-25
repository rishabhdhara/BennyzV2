import { calculateServerOrderTotals, generateInvoiceNumber } from './_lib/pricing.js';
import { persistConfirmedOrder, findOrderBy, resolveUserIdFromAuthHeader, supabaseAdmin } from './_lib/supabaseAdmin.js';
import {
  ApiRequest,
  ApiResponse,
  getClientIp,
  headerValue,
  rateLimit,
  validateAddress,
  isGstin,
  cleanText,
  newOrderNumber,
  sha256,
} from './_lib/security.js';

const COD_MAX_TOTAL_INR = Number(process.env.COD_MAX_TOTAL_INR || 5000);

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const ip = getClientIp(req);
  if (!rateLimit(`cod:${ip}`, 5, 15 * 60_000)) {
    return res.status(429).json({ error: 'Too many orders from this connection. Please try again later.' });
  }
  if (!supabaseAdmin) return res.status(503).json({ error: 'Orders are unavailable right now.' });

  try {
    const body = req.body || {};
    const address = validateAddress(body.address);
    const gstin = cleanText(body.customerGstin, 15).toUpperCase();
    if (!isGstin(gstin)) throw new Error('Please enter a valid GSTIN or leave it blank.');
    const discountCode = cleanText(body.discountCode, 30);
    const totals = calculateServerOrderTotals(body.items || [], discountCode);

    if (totals.total > COD_MAX_TOTAL_INR) {
      throw new Error(`Cash on Delivery is available for orders up to ₹${COD_MAX_TOTAL_INR}. Please pay online.`);
    }
    if (!rateLimit(`cod-phone:${address.phone}`, 3, 60 * 60_000)) {
      return res.status(429).json({ error: 'Too many orders for this phone number. Please try again later.' });
    }

    // Duplicate-order prevention: identical cart + contact within 10 minutes returns the first order.
    const idempotencyKey = sha256(
      JSON.stringify([address.email, address.phone, address.pinCode, totals.validatedItems, discountCode.toUpperCase(), Math.floor(Date.now() / (10 * 60_000))])
    );
    const since = new Date(Date.now() - 10 * 60_000).toISOString();
    const dupe = await findOrderBy('idempotency_key', idempotencyKey, since);
    if (dupe) {
      return res.status(200).json({
        confirmed: true,
        duplicate: true,
        orderNumber: dupe.order_number,
        invoiceNumber: dupe.invoice_number,
      });
    }

    const orderNumber = newOrderNumber('BZ');
    const userId = await resolveUserIdFromAuthHeader(headerValue(req, 'authorization'));
    const persisted = await persistConfirmedOrder({
      orderNumber,
      invoiceNumber: generateInvoiceNumber(orderNumber),
      userId,
      customerEmail: address.email,
      customerName: address.fullName,
      customerPhone: address.phone,
      shippingAddress: address as unknown as Record<string, unknown>,
      billingAddress: address as unknown as Record<string, unknown>,
      customerGstin: gstin,
      paymentMethod: 'cod',
      paymentStatus: 'cod_pending',
      discountCode: discountCode.toUpperCase() || undefined,
      totals,
      itemMetadata: (body.items || []).slice(0, 10),
      idempotencyKey: `${idempotencyKey}`,
    });

    // Never tell the customer an order is confirmed if it was not stored.
    if (!persisted.saved) {
      return res.status(500).json({ error: 'We could not place your order. Please try again.' });
    }

    return res.status(200).json({
      confirmed: true,
      orderNumber: persisted.orderNumber,
      invoiceNumber: persisted.invoiceNumber,
      totals: { subtotal: totals.subtotal, discount: totals.discount, shippingFee: totals.shippingFee, total: totals.total },
    });
  } catch (err) {
    return res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid order.' });
  }
}
