import { verifyRazorpaySignature } from './_lib/pricing.js';
import { fetchRazorpayPayment } from './_lib/razorpay.js';
import { finalizeIntent } from './_lib/finalize.js';
import { ApiRequest, ApiResponse, getClientIp, rateLimit, cleanText } from './_lib/security.js';

/**
 * The browser only sends the three Razorpay identifiers. Items, prices, address
 * and amount come from the server-side payment intent created in /api/create-order,
 * and the real payment status/amount is fetched from Razorpay itself.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!rateLimit(`verify:${getClientIp(req)}`, 20, 10 * 60_000)) {
    return res.status(429).json({ verified: false, error: 'Too many attempts. Please wait.' });
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) return res.status(503).json({ verified: false, error: 'Payments are not available.' });

  const orderId = cleanText(req.body?.razorpay_order_id, 40);
  const paymentId = cleanText(req.body?.razorpay_payment_id, 40);
  const signature = cleanText(req.body?.razorpay_signature, 128);

  if (!verifyRazorpaySignature(orderId, paymentId, signature, keySecret)) {
    return res.status(400).json({ verified: false, error: 'Payment verification failed.' });
  }

  const payment = await fetchRazorpayPayment(paymentId);
  if (!payment) return res.status(502).json({ verified: false, error: 'Could not confirm payment right now.' });

  if (payment.status === 'authorized') {
    // Not captured yet: the webhook will finalize it once Razorpay captures.
    return res.status(202).json({
      verified: false,
      pending: true,
      error: 'Your payment is being confirmed. You will receive an email once it completes.',
    });
  }

  const result = await finalizeIntent(orderId, payment);
  if (!result.saved) {
    const code = result.status === 'mismatch' ? 400 : 500;
    return res.status(code).json({
      verified: false,
      error: 'We could not finalize this order. If money was debited, contact support with your payment ID.',
    });
  }

  return res.status(200).json({
    verified: true,
    orderNumber: result.orderNumber,
    invoiceNumber: result.invoiceNumber,
    razorpayOrderId: orderId,
    razorpayPaymentId: payment.id,
  });
}
