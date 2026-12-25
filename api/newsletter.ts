import { supabaseAdmin } from './_lib/supabaseAdmin.js';
import { ApiRequest, ApiResponse, cleanText, getClientIp, isEmail, rateLimit } from './_lib/security.js';

/**
 * Newsletter signup endpoint.
 * Rate-limited per IP, email-validated, and stored in public.newsletter_subscribers
 * (which has RLS enabled with no anon/authenticated policies).
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const ip = getClientIp(req);
  if (!rateLimit(`newsletter:${ip}`, 5, 15 * 60_000)) {
    return res.status(429).json({ error: 'Too many requests. Please try again later.' });
  }

  if (!supabaseAdmin) {
    return res.status(503).json({
      error: 'Newsletter signups are not connected yet. Please reach out via our Contact page.',
    });
  }

  const email = cleanText(req.body?.email, 254).toLowerCase();
  if (!isEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const { error } = await supabaseAdmin
    .from('newsletter_subscribers')
    .insert({ email, source: 'storefront_footer' });

  if (error) {
    if (error.code === '23505') {
      return res.status(200).json({ subscribed: true, alreadySubscribed: true });
    }
    console.error('newsletter insert failed', error.code);
    return res.status(500).json({ error: 'Unable to subscribe right now. Please try again later.' });
  }

  return res.status(200).json({ subscribed: true });
}
