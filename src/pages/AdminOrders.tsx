import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, FileText, CheckCircle2, AlertCircle } from 'lucide-react';
import { formatPrice } from '../utils/formatters';

interface AdminOrderItem {
  id: string;
  product_name: string;
  color_name: string;
  size: string;
  quantity: number;
  line_total: number;
}

interface AdminOrderRow {
  id: string;
  order_number: string;
  invoice_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  payment_method: string;
  payment_status: string;
  order_status: string;
  total: number;
  courier_name: string;
  tracking_number: string;
  tracking_url: string;
  estimated_delivery: string;
  created_at: string;
  order_items: AdminOrderItem[];
}

export const AdminOrders: React.FC = () => {
  const { session, loading: authLoading } = useAuth();
  const token = session?.access_token || '';
  const [authenticated, setAuthenticated] = useState(false);
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [drafts, setDrafts] = useState<
    Record<
      string,
      {
        orderStatus: string;
        courierName: string;
        trackingNumber: string;
        trackingUrl: string;
        estimatedDelivery: string;
        note: string;
      }
    >
  >({});

  const loadOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin-orders', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'You are not authorised to view this page.');
        setAuthenticated(false);
        return;
      }

      const rows = (data.orders || []) as AdminOrderRow[];
      setOrders(rows);
      setAuthenticated(true);

      const nextDrafts: typeof drafts = {};
      rows.forEach((r) => {
        nextDrafts[r.order_number] = {
          orderStatus: r.order_status,
          courierName: r.courier_name || '',
          trackingNumber: r.tracking_number || '',
          trackingUrl: r.tracking_url || '',
          estimatedDelivery: r.estimated_delivery || '',
          note: '',
        };
      });
      setDrafts(nextDrafts);
    } catch {
      setError('Unable to reach /api/admin-orders. Run via Vercel deployment or vercel dev.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (token) loadOrders();
  };

  const handleSaveOrderUpdate = async (orderNumber: string) => {
    const draft = drafts[orderNumber];
    if (!draft) return;

    setError(null);
    setFeedback(null);

    try {
      const res = await fetch('/api/admin-orders', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ orderNumber, ...draft }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not update order.');
        return;
      }

      setFeedback(`Updated ${orderNumber} (${draft.orderStatus}).`);
      await loadOrders();
    } catch {
      setError('Network error while updating order.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="border-b border-brand-gold/25 pb-5">
        <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold block">
          Store Operations
        </span>
        <h1 className="font-display text-3xl font-semibold text-brand-ivory mt-1">
          Orders, Billing &amp; Fulfillment
        </h1>
      </div>

      {error && (
        <div className="bg-brand-oxblood/45 border border-brand-copper/60 p-4 flex items-start gap-2.5 text-xs text-brand-ivory">
          <AlertCircle className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {feedback && (
        <div className="bg-brand-surface border border-brand-gold/40 p-4 flex items-start gap-2.5 text-xs text-brand-ivory">
          <CheckCircle2 className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
          <span>{feedback}</span>
        </div>
      )}

      {!authenticated ? (
        <form
          onSubmit={handleLogin}
          className="max-w-md bg-brand-surface border border-brand-gold/30 p-6 sm:p-8 space-y-4"
        >
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-brand-ivory">
            <Lock className="w-4 h-4 text-brand-gold" />
            <span>Staff Sign-in Required</span>
          </div>
          <p className="text-xs text-brand-tobacco leading-relaxed">
            {token ? 'Signed in. Only accounts on the admin allow-list can open the orders console.' : 'Please sign in with your staff account first.'}
          </p>
          {!token && !authLoading && (
            <Link to="/login" className="block text-center text-xs text-brand-gold underline">Go to login</Link>
          )}
          <button
            type="submit"
            disabled={loading || !token}
            className="w-full py-3 bg-brand-gold text-brand-obsidian text-xs uppercase tracking-[0.15em] font-semibold hover:bg-brand-tobacco transition-colors disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Open Orders Console'}
          </button>
        </form>
      ) : orders.length === 0 ? (
        <div className="bg-brand-surface border border-brand-gold/25 p-10 text-center text-xs text-brand-tobacco">
          No orders recorded in Supabase yet.
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const draft = drafts[order.order_number];
            if (!draft) return null;

            return (
              <div key={order.id} className="bg-brand-surface border border-brand-gold/30 p-6 space-y-5 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-brand-border pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-semibold text-sm text-brand-gold">
                        {order.order_number}
                      </span>
                      <span className="font-mono text-[11px] text-brand-tobacco">
                        {order.invoice_number}
                      </span>
                    </div>
                    <p className="text-brand-tobacco">
                      {order.customer_name} · {order.customer_email} · +91 {order.customer_phone}
                    </p>
                    <p className="text-brand-ivory font-medium">
                      {formatPrice(order.total)} · {order.payment_method.toUpperCase()} ({order.payment_status})
                    </p>
                  </div>

                  <Link
                    to={`/invoice/${encodeURIComponent(order.order_number)}?contact=${encodeURIComponent(order.customer_email)}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-brand-gold/40 text-brand-gold hover:bg-brand-gold hover:text-brand-obsidian text-[11px] uppercase tracking-[0.12em] transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Invoice</span>
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <select
                    value={draft.orderStatus}
                    onChange={(e) =>
                      setDrafts({
                        ...drafts,
                        [order.order_number]: { ...draft, orderStatus: e.target.value },
                      })
                    }
                    className="bg-brand-obsidian border border-brand-gold/30 text-brand-ivory px-2.5 py-2 text-xs"
                  >
                    <option value="confirmed">Confirmed</option>
                    <option value="packed">Packed</option>
                    <option value="shipped">Shipped</option>
                    <option value="out_for_delivery">Out for Delivery</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>

                  <input
                    type="text"
                    value={draft.courierName}
                    onChange={(e) =>
                      setDrafts({
                        ...drafts,
                        [order.order_number]: { ...draft, courierName: e.target.value },
                      })
                    }
                    placeholder="Courier (e.g. Delhivery)"
                    className="bg-brand-obsidian border border-brand-gold/30 text-brand-ivory placeholder-brand-tobacco/55 px-2.5 py-2 text-xs"
                  />

                  <input
                    type="text"
                    value={draft.trackingNumber}
                    onChange={(e) =>
                      setDrafts({
                        ...drafts,
                        [order.order_number]: { ...draft, trackingNumber: e.target.value },
                      })
                    }
                    placeholder="AWB / Tracking No."
                    className="bg-brand-obsidian border border-brand-gold/30 text-brand-ivory placeholder-brand-tobacco/55 px-2.5 py-2 text-xs font-mono"
                  />

                  <input
                    type="text"
                    value={draft.estimatedDelivery}
                    onChange={(e) =>
                      setDrafts({
                        ...drafts,
                        [order.order_number]: { ...draft, estimatedDelivery: e.target.value },
                      })
                    }
                    placeholder="Est. delivery (e.g. 29 Nov)"
                    className="bg-brand-obsidian border border-brand-gold/30 text-brand-ivory placeholder-brand-tobacco/55 px-2.5 py-2 text-xs"
                  />

                  <button
                    type="button"
                    onClick={() => handleSaveOrderUpdate(order.order_number)}
                    className="bg-brand-gold text-brand-obsidian px-4 py-2 text-xs uppercase tracking-[0.12em] font-semibold hover:bg-brand-tobacco transition-colors"
                  >
                    Update Status
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
