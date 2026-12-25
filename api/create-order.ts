import { calculateServerOrderTotals } from './_lib/pricing.js';
import { createRazorpayOrder, razorpayConfigured } from './_lib/razorpay.js';
import { supabaseAdmin, resolveUserIdFromAuthHeader } from './_lib/supabaseAdmin.js';
import {
  ApiRequest,
  ApiResponse,
  getClientIp,
  headerValue,
  rateLimit,
  validateAddress,
  isGstin,
  cleanText,
} from './_lib/security.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!rateLimit(`create:${getClientIp(req)}`, 15, 10 * 60_000)) {
    return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
  }
  if (!razorpayConfigured() || !supabaseAdmin) {
    return res.status(503).json({ error: 'Online payments are not available right now.' });
  }

  try {
    const body = req.body || {};
    const totals = calculateServerOrderTotals(body.items || [], cleanText(body.discountCode, 30));
    const address = validateAddress(body.address);
    const gstin = cleanText(body.customerGstin, 15).toUpperCase();
    if (!isGstin(gstin)) throw new Error('Please enter a valid GSTIN or leave it blank.');
    const billing = body.billingAddress ? validateAddress({ ...address, ...body.billingAddress }) : address;
    const userId = await resolveUserIdFromAuthHeader(headerValue(req, 'authorization'));

    const rzp = await createRazorpayOrder({
      amount: totals.amountInPaise,
      currency: 'INR',
      receipt: `bz_${Date.now()}`,
      notes: { brand: 'BENNYZ' },
    });

    // Server-side snapshot: verification later uses THIS, never what the browser sends.
    const { error } = await supabaseAdmin.from('payment_intents').insert({
      razorpay_order_id: rzp.id,
      amount_paise: totals.amountInPaise,
      totals,
      address,
      billing_address: billing,
      customer_gstin: gstin,
      discount_code: cleanText(body.discountCode, 30).toUpperCase() || null,
      item_metadata: (body.items || []).slice(0, 10).map((i: any) => ({
        productId: cleanText(i?.productId, 30),
        fit: cleanText(i?.fit, 30),
        colorName: cleanText(i?.colorName, 40),
      })),
      user_id: userId,
    });
    if (error) {
      console.error('payment_intents insert failed', error.code);
      return res.status(500).json({ error: 'Unable to start payment. Please try again.' });
    }

    return res.status(200).json({
      orderId: rzp.id,
      amount: rzp.amount,
      currency: rzp.currency,
      totals: {
        subtotal: totals.subtotal,
        discount: totals.discount,
        shippingFee: totals.shippingFee,
        total: totals.total,
      },
    });
  } catch (err) {
    return res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid order.' });
  }
}
