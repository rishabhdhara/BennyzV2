import { supabaseAdmin, persistConfirmedOrder, findOrderBy, PersistResult } from './supabaseAdmin.js';
import { generateInvoiceNumber, CalculatedOrderTotals } from './pricing.js';
import { newOrderNumber } from './security.js';
import type { RazorpayPayment } from './razorpay.js';

/**
 * Turn a server-stored payment intent into a confirmed order, exactly once.
 * Used by BOTH /api/verify-payment and the webhook, so whichever arrives first wins
 * and the other becomes a harmless no-op (DB unique indexes enforce this).
 */
export async function finalizeIntent(
  razorpayOrderId: string,
  payment: RazorpayPayment
): Promise<PersistResult & { status: 'ok' | 'mismatch' | 'missing' }> {
  if (!supabaseAdmin) return { saved: false, status: 'missing', error: 'Database not configured.' };

  const { data: intent } = await supabaseAdmin
    .from('payment_intents')
    .select('*')
    .eq('razorpay_order_id', razorpayOrderId)
    .maybeSingle();
  if (!intent) return { saved: false, status: 'missing', error: 'Unknown payment order.' };

  // Already finalized? Return the same order (idempotent replay).
  const existing = await findOrderBy('razorpay_order_id', razorpayOrderId);
  if (existing) {
    return {
      saved: true,
      duplicate: true,
      status: 'ok',
      orderId: existing.id,
      orderNumber: existing.order_number,
      invoiceNumber: existing.invoice_number,
    };
  }

  // Independent checks against what the provider says was REALLY paid.
  if (
    payment.order_id !== razorpayOrderId ||
    payment.currency !== 'INR' ||
    payment.amount !== intent.amount_paise ||
    payment.status !== 'captured'
  ) {
    return { saved: false, status: 'mismatch', error: 'Payment does not match the order.' };
  }

  const totals = intent.totals as CalculatedOrderTotals;
  const orderNumber = newOrderNumber('BZ');
  const result = await persistConfirmedOrder({
    orderNumber,
    invoiceNumber: generateInvoiceNumber(orderNumber),
    userId: intent.user_id,
    customerEmail: intent.address.email,
    customerName: intent.address.fullName,
    customerPhone: intent.address.phone,
    shippingAddress: intent.address,
    billingAddress: intent.billing_address || intent.address,
    customerGstin: intent.customer_gstin || '',
    paymentMethod: payment.method || 'online',
    paymentStatus: 'paid',
    razorpayOrderId,
    razorpayPaymentId: payment.id,
    discountCode: intent.discount_code || undefined,
    totals,
    itemMetadata: intent.item_metadata || undefined,
  });

  if (result.saved) {
    await supabaseAdmin
      .from('payment_intents')
      .update({ status: 'completed', order_number: result.orderNumber })
      .eq('razorpay_order_id', razorpayOrderId);
  }
  return { ...result, status: 'ok' };
}
