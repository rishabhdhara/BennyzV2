import { createClient } from '@supabase/supabase-js';
import type { CalculatedOrderTotals } from './pricing.js';

// Server config comes ONLY from environment variables (no hardcoded project URL).
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export const isSupabaseAdminConfigured = Boolean(supabaseUrl && serviceRoleKey);

export const supabaseAdmin = isSupabaseAdminConfigured
  ? createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

export async function resolveUserIdFromAuthHeader(
  authHeader?: string
): Promise<string | null> {
  if (!supabaseAdmin || !authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;

  const { data, error } = await supabaseAdmin.auth.getUser(match[1]);
  if (error || !data?.user) return null;
  return data.user.id;
}

export interface OrderStatusEvent {
  status: string;
  label: string;
  timestamp: string;
  note?: string;
}

export interface PersistOrderInput {
  orderNumber: string;
  invoiceNumber: string;
  userId: string | null;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  shippingAddress: Record<string, unknown>;
  billingAddress?: Record<string, unknown>;
  customerGstin?: string;
  paymentMethod: string;
  paymentStatus: 'paid' | 'cod_pending' | 'pending' | 'failed';
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  discountCode?: string;
  totals: CalculatedOrderTotals;
  itemMetadata?: Array<{ productId: string; fit?: string; colorName?: string }>;
  idempotencyKey?: string;
}

export interface PersistResult {
  saved: boolean;
  orderId?: string;
  orderNumber?: string;
  invoiceNumber?: string;
  duplicate?: boolean;
  error?: string;
}

/** Look up an already-created order by a unique key (idempotent replays). */
export async function findOrderBy(
  column: 'razorpay_order_id' | 'razorpay_payment_id' | 'idempotency_key',
  value: string,
  since?: string
): Promise<{ id: string; order_number: string; invoice_number: string } | null> {
  if (!supabaseAdmin || !value) return null;
  let q = supabaseAdmin.from('orders').select('id, order_number, invoice_number').eq(column, value);
  if (since) q = q.gte('created_at', since);
  const { data } = await q.limit(1).maybeSingle();
  return data || null;
}

export async function persistConfirmedOrder(input: PersistOrderInput): Promise<PersistResult> {
  if (!supabaseAdmin) {
    return { saved: false, error: 'Supabase server credentials not configured.' };
  }

  const nowIso = new Date().toISOString();
  const initialHistory: OrderStatusEvent[] = [
    {
      status: 'confirmed',
      label:
        input.paymentStatus === 'paid'
          ? 'Order Confirmed & Payment Verified'
          : 'Order Confirmed (Cash on Delivery)',
      timestamp: nowIso,
      note:
        input.paymentStatus === 'paid'
          ? `Paid via ${input.paymentMethod.toUpperCase()}${input.razorpayPaymentId ? ` (${input.razorpayPaymentId})` : ''}`
          : 'Payment due upon doorstep delivery',
    },
  ];

  const { data: orderRow, error: orderErr } = await supabaseAdmin
    .from('orders')
    .insert({
      order_number: input.orderNumber,
      invoice_number: input.invoiceNumber,
      user_id: input.userId,
      customer_email: input.customerEmail,
      customer_name: input.customerName,
      customer_phone: input.customerPhone,
      shipping_address: input.shippingAddress,
      billing_address: input.billingAddress || input.shippingAddress,
      customer_gstin: input.customerGstin || '',
      idempotency_key: input.idempotencyKey || null,
      payment_method: input.paymentMethod,
      payment_status: input.paymentStatus,
      order_status: 'confirmed',
      razorpay_order_id: input.razorpayOrderId || null,
      razorpay_payment_id: input.razorpayPaymentId || null,
      discount_code: input.discountCode || null,
      subtotal: input.totals.subtotal,
      discount: input.totals.discount,
      shipping_fee: input.totals.shippingFee,
      taxable_amount: input.totals.taxableAmount,
      tax_amount: input.totals.taxAmount,
      gst_rate_percent: input.totals.gstRatePercent,
      total: input.totals.total,
      status_history: initialHistory,
    })
    .select('id')
    .single();

  if (orderErr || !orderRow) {
    // 23505 = unique violation: the same payment/order/idempotency key was already stored.
    if (orderErr?.code === '23505') {
      const existing =
        (input.razorpayOrderId && (await findOrderBy('razorpay_order_id', input.razorpayOrderId))) ||
        (input.razorpayPaymentId && (await findOrderBy('razorpay_payment_id', input.razorpayPaymentId))) ||
        (input.idempotencyKey && (await findOrderBy('idempotency_key', input.idempotencyKey))) ||
        null;
      if (existing) {
        return {
          saved: true,
          duplicate: true,
          orderId: existing.id,
          orderNumber: existing.order_number,
          invoiceNumber: existing.invoice_number,
        };
      }
    }
    console.error('persistConfirmedOrder insert failed', orderErr?.code);
    return { saved: false, error: 'Failed to store order.' };
  }

  const itemRows = input.totals.validatedItems.map((it, idx) => {
    const meta = input.itemMetadata?.[idx];
    return {
      order_id: orderRow.id,
      product_id: it.productId,
      product_name: it.name,
      fit: meta?.fit || '',
      color_name: meta?.colorName || it.colorCode || '',
      size: it.size,
      quantity: it.quantity,
      unit_price: it.unitPrice,
      line_total: it.lineTotal,
    };
  });

  const { error: itemsErr } = await supabaseAdmin.from('order_items').insert(itemRows);
  if (itemsErr) {
    console.error('persistConfirmedOrder items insert failed', itemsErr.code);
    await supabaseAdmin.from('orders').delete().eq('id', orderRow.id); // avoid half-written orders
    return { saved: false, error: 'Failed to store order items.' };
  }

  return {
    saved: true,
    orderId: orderRow.id,
    orderNumber: input.orderNumber,
    invoiceNumber: input.invoiceNumber,
  };
}
