import { supabaseAdmin, resolveUserIdFromAuthHeader, OrderStatusEvent } from './_lib/supabaseAdmin.js';
import { ApiRequest, ApiResponse, headerValue, rateLimit, getClientIp, cleanText } from './_lib/security.js';

/**
 * Admin access = a real Supabase login (Bearer JWT) whose user id exists in the
 * `admin_users` table. There is no shared secret and nothing admin-related ships to the browser.
 * Long-term: manage orders in Shopify Admin and delete this endpoint.
 */
const VALID_STATUSES = ['confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'];
const STATUS_LABELS: Record<string, string> = {
  confirmed: 'Order Confirmed',
  packed: 'Packed & Ready for Dispatch',
  shipped: 'Shipped via Courier',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Order Cancelled',
};

async function requireAdmin(req: ApiRequest): Promise<string | null> {
  const userId = await resolveUserIdFromAuthHeader(headerValue(req, 'authorization'));
  if (!userId || !supabaseAdmin) return null;
  const { data } = await supabaseAdmin.from('admin_users').select('user_id').eq('user_id', userId).maybeSingle();
  return data ? userId : null;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!supabaseAdmin) return res.status(503).json({ error: 'Service unavailable.' });
  if (!rateLimit(`admin:${getClientIp(req)}`, 60, 10 * 60_000)) {
    return res.status(429).json({ error: 'Too many requests.' });
  }
  const adminId = await requireAdmin(req);
  if (!adminId) return res.status(403).json({ error: 'Not authorised.' });

  if (req.method === 'GET') {
    const { data, error } = await supabaseAdmin
      .from('orders')
      .select(
        `id, order_number, invoice_number, customer_name, customer_email, customer_phone,
         payment_method, payment_status, order_status, total, courier_name, tracking_number,
         tracking_url, estimated_delivery, created_at,
         order_items (id, product_name, color_name, size, quantity, line_total)`
      )
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) return res.status(500).json({ error: 'Could not load orders.' });
    return res.status(200).json({ orders: data || [] });
  }

  if (req.method === 'PATCH') {
    const b = req.body || {};
    const orderNumber = cleanText(b.orderNumber, 30).toUpperCase();
    const orderStatus = cleanText(b.orderStatus, 30);
    if (!orderNumber || !VALID_STATUSES.includes(orderStatus)) {
      return res.status(400).json({ error: 'Valid orderNumber and orderStatus are required.' });
    }
    const trackingUrl = cleanText(b.trackingUrl, 300);
    if (trackingUrl && !/^https:\/\//i.test(trackingUrl)) {
      return res.status(400).json({ error: 'Tracking URL must start with https://' });
    }

    const { data: existing } = await supabaseAdmin
      .from('orders')
      .select('id, status_history')
      .eq('order_number', orderNumber)
      .maybeSingle();
    if (!existing) return res.status(404).json({ error: 'Order not found.' });

    const prev = Array.isArray(existing.status_history) ? (existing.status_history as OrderStatusEvent[]) : [];
    const awb = cleanText(b.trackingNumber, 60);
    const updates: Record<string, unknown> = {
      order_status: orderStatus,
      status_history: [
        ...prev,
        {
          status: orderStatus,
          label: STATUS_LABELS[orderStatus],
          timestamp: new Date().toISOString(),
          note: cleanText(b.note, 300) || (awb ? `AWB: ${awb}` : undefined),
        },
      ],
    };
    if (b.courierName !== undefined) updates.courier_name = cleanText(b.courierName, 60);
    if (b.trackingNumber !== undefined) updates.tracking_number = awb;
    if (b.trackingUrl !== undefined) updates.tracking_url = trackingUrl;
    if (b.estimatedDelivery !== undefined) updates.estimated_delivery = cleanText(b.estimatedDelivery, 60);

    const { error } = await supabaseAdmin.from('orders').update(updates).eq('id', existing.id);
    if (error) return res.status(500).json({ error: 'Could not update order.' });
    console.log(`admin ${adminId} updated ${orderNumber} -> ${orderStatus}`);
    return res.status(200).json({ updated: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
