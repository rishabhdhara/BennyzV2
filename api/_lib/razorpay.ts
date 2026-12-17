/** Server-side Razorpay helpers. Never import this from frontend code. */
const basicAuth = () => {
  const id = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!id || !secret) return null;
  return 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64');
};

export const razorpayConfigured = () => Boolean(basicAuth());

export interface RazorpayPayment {
  id: string;
  order_id: string | null;
  status: string; // created | authorized | captured | refunded | failed
  amount: number;
  currency: string;
  method?: string;
}

/** Ask Razorpay directly for the real payment state. Never trust the browser. */
export async function fetchRazorpayPayment(paymentId: string): Promise<RazorpayPayment | null> {
  const auth = basicAuth();
  if (!auth || !/^pay_[A-Za-z0-9]+$/.test(paymentId)) return null;
  const res = await fetch(`https://api.razorpay.com/v1/payments/${paymentId}`, {
    headers: { Authorization: auth },
  });
  if (!res.ok) return null;
  return (await res.json()) as RazorpayPayment;
}

export async function createRazorpayOrder(body: Record<string, unknown>) {
  const auth = basicAuth();
  if (!auth) throw new Error('Payments are not configured.');
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { Authorization: auth, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error('Failed to create payment order.');
  return data as { id: string; amount: number; currency: string };
}
