import { resolveUserIdFromAuthHeader, supabaseAdmin } from './_lib/supabaseAdmin.js';
import { ApiRequest, ApiResponse, getClientIp, headerValue, rateLimit, cleanText, maskName } from './_lib/security.js';

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v || '').trim();
const NOT_FOUND = 'We could not find an order matching those details.';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  if (!supabaseAdmin) return res.status(503).json({ error: 'Order tracking is unavailable right now.' });

  const ip = getClientIp(req);
  // Brute-force protection: per-IP, and per-IP per order number.
  const orderNumber = cleanText(first(req.query?.orderNumber), 30).toUpperCase();
  if (!/^BZ(-COD)?-[A-Z0-9]{6,12}$/.test(orderNumber)) {
    rateLimit(`track:${ip}`, 30, 15 * 60_000);
    return res.status(404).json({ error: NOT_FOUND });
  }
  if (!rateLimit(`track:${ip}`, 30, 15 * 60_000) || !rateLimit(`track:${ip}:${orderNumber}`, 6, 15 * 60_000)) {
    return res.status(429).json({ error: 'Too many attempts. Please try again later.' });
  }

  const contact = cleanText(first(req.query?.contact), 254);
  const requesterId = await resolveUserIdFromAuthHeader(headerValue(req, 'authorization'));

  const { data: order, error } = await supabaseAdmin
    .from('orders')
    .select(
      `id, order_number, invoice_number, user_id, customer_email, customer_name, customer_phone,
       shipping_address, billing_address, customer_gstin, payment_method, payment_status,
       order_status, discount_code, subtotal, discount, shipping_fee, taxable_amount, tax_amount,
       gst_rate_percent, total, courier_name, tracking_number, tracking_url, estimated_delivery,
       status_history, created_at,
       order_items (id, product_id, product_name, fit, color_name, size, quantity, unit_price, line_total)`
    )
    .eq('order_number', orderNumber)
    .maybeSingle();

  if (error) return res.status(500).json({ error: 'Unable to look up the order right now.' });

  const isOwner = Boolean(requesterId && order?.user_id && requesterId === order.user_id);
  const digits = contact.replace(/\D/g, '').slice(-10);
  const contactOk =
    Boolean(order) &&
    Boolean(contact) &&
    (contact.toLowerCase() === String(order!.customer_email || '').toLowerCase() ||
      (digits.length === 10 && digits === String(order!.customer_phone || '').replace(/\D/g, '').slice(-10)));

  // Same response for "no such order" and "wrong contact": no order-number enumeration.
  if (!order || (!isOwner && !contactOk)) return res.status(404).json({ error: NOT_FOUND });

  const { user_id: _uid, ...safe } = order as Record<string, any>;

  if (isOwner) return res.status(200).json({ order: safe });

  // Guest view: tracking info only. Personal data is masked/omitted.
  const addr = (order.shipping_address || {}) as Record<string, string>;
  return res.status(200).json({
    order: {
      ...safe,
      customer_email: '',
      customer_phone: '',
      customer_name: maskName(String(order.customer_name || '')),
      customer_gstin: '',
      shipping_address: { city: addr.city || '', state: addr.state || '' },
      billing_address: { city: addr.city || '', state: addr.state || '' },
    },
  });
}
