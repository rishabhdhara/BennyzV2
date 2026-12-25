import { verifyRazorpayWebhookSignature } from './_lib/pricing.js';
import { supabaseAdmin } from './_lib/supabaseAdmin.js';
import { finalizeIntent } from './_lib/finalize.js';
import { ApiRequest, ApiResponse, headerValue, readRawBody } from './_lib/security.js';

// Vercel: disable body parsing so the signature is verified on the EXACT raw bytes.
export const config = { api: { bodyParser: false } };

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !supabaseAdmin) return res.status(503).json({ error: 'Webhook not configured.' });

  let rawBody = '';
  try {
    rawBody = await readRawBody(req);
  } catch {
    return res.status(413).json({ error: 'Invalid payload.' });
  }

  if (!verifyRazorpayWebhookSignature(rawBody, headerValue(req, 'x-razorpay-signature'), secret)) {
    return res.status(400).json({ error: 'Invalid signature.' });
  }

  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return res.status(400).json({ error: 'Invalid JSON.' });
  }

  // Duplicate delivery protection: Razorpay retries with the same event id.
  const eventId = headerValue(req, 'x-razorpay-event-id');
  if (eventId) {
    const { error } = await supabaseAdmin
      .from('webhook_events')
      .insert({ event_id: eventId, event: String(payload.event || '').slice(0, 60) });
    if (error?.code === '23505') return res.status(200).json({ received: true, duplicate: true });
  }

  const payment = payload?.payload?.payment?.entity;
  const orderId = payment?.order_id as string | undefined;

  if (payload.event === 'payment.captured' && orderId && payment?.id) {
    await finalizeIntent(orderId, {
      id: payment.id,
      order_id: orderId,
      status: payment.status,
      amount: payment.amount,
      currency: payment.currency,
      method: payment.method,
    });
  } else if (payload.event === 'payment.failed' && orderId) {
    // Never downgrade an order that is already paid.
    await supabaseAdmin
      .from('payment_intents')
      .update({ status: 'failed' })
      .eq('razorpay_order_id', orderId)
      .eq('status', 'created');
  }

  return res.status(200).json({ received: true });
}
