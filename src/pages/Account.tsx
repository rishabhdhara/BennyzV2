import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Package, User as UserIcon, CheckCircle2, ArrowRight, FileText, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BRAND_CONFIG } from '../data/siteConfig';
import { supabase } from '../lib/supabase';
import { fetchShopifyCustomerOrders } from '../services/shopify/customerAuth';
import {
  buildCancellationMailto,
  fetchIndianPinCode,
  formatPrice,
  isOrderCancellationEligible,
} from '../utils/formatters';
import { Seo } from '../components/Seo';

const CANCEL_REQUESTS_KEY = 'bennyz_cancel_requests_v1';
const CANCELLATION_REASONS = [
  'Ordered by mistake',
  'Need to change size or colour',
  'Incorrect delivery address',
  'Expected delivery is too slow',
  'Other',
];

interface OrderItemRecord {
  id: string;
  product_name: string;
  fit: string;
  color_name: string;
  size: string;
  quantity: number;
  line_total: number;
}

interface OrderRecord {
  id: string;
  order_number: string;
  payment_method: string;
  payment_status: string;
  order_status: string;
  total: number;
  created_at: string;
  order_items: OrderItemRecord[];
}

export const Account: React.FC = () => {
  const { user, profile, loading, authProvider, isAuthConfigured, signOut, updateProfile } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState<string>(CANCELLATION_REASONS[0]);
  const [cancelNote, setCancelNote] = useState<string>('');
  const [cancelRequested, setCancelRequested] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem(CANCEL_REQUESTS_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  const handleSubmitCancellation = (orderNumber: string) => {
    const next = { ...cancelRequested, [orderNumber]: true };
    setCancelRequested(next);
    try {
      window.localStorage.setItem(CANCEL_REQUESTS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    const mailtoUrl = buildCancellationMailto(
      BRAND_CONFIG.supportEmail,
      orderNumber,
      cancelReason,
      user?.email,
      cancelNote
    );
    setCancelTargetId(null);
    setCancelNote('');
    window.location.href = mailtoUrl;
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const errDesc = params.get('error_description') || params.get('error');
    if (errDesc) {
      navigate(`/login?error_description=${encodeURIComponent(errDesc)}`, { replace: true });
      return;
    }

    if (!loading && !user) {
      navigate('/login?redirect=/account', { replace: true });
      return;
    }
    if (!loading && user) {
      try {
        const pendingRedirect = sessionStorage.getItem('bennyz_auth_redirect');
        if (pendingRedirect && pendingRedirect !== '/account') {
          sessionStorage.removeItem('bennyz_auth_redirect');
          navigate(pendingRedirect, { replace: true });
        }
      } catch {
        // ignore storage errors
      }
    }
  }, [loading, user, navigate]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
      setStreet(profile.default_address?.street || '');
      setCity(profile.default_address?.city || '');
      setStateName(profile.default_address?.state || '');
      setPinCode(profile.default_address?.pinCode || '');
    } else if (user) {
      setFullName((user.user_metadata?.full_name as string) || '');
      setPhone((user.user_metadata?.phone as string) || '');
    }
  }, [profile, user]);

  useEffect(() => {
    if (!user) return;

    if (authProvider === 'shopify') {
      setOrdersLoading(true);
      fetchShopifyCustomerOrders()
        .then((shopifyOrders) => {
          setOrders(
            shopifyOrders.map((o) => ({
              id: o.id,
              order_number: o.orderNumber,
              payment_method: 'SHOPIFY',
              payment_status: o.financialStatus,
              order_status: o.fulfillmentStatus,
              total: o.total,
              created_at: o.processedAt,
              order_items: o.items.map((item) => ({
                id: item.id,
                product_name: item.title,
                fit: '',
                color_name: '',
                size: item.variantTitle || 'Standard',
                quantity: item.quantity,
                line_total: item.lineTotal,
              })),
            }))
          );
        })
        .catch(() => {
          setOrders([]);
        })
        .finally(() => setOrdersLoading(false));
      return;
    }

    if (!supabase) return;
    setOrdersLoading(true);
    supabase
      .from('orders')
      .select(
        'id, order_number, payment_method, payment_status, order_status, total, created_at, order_items (id, product_name, fit, color_name, size, quantity, line_total)'
      )
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!error && data) {
          setOrders(data as OrderRecord[]);
        }
        setOrdersLoading(false);
      });
  }, [user, authProvider]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMessage(null);

    const res = await updateProfile({
      full_name: fullName.trim(),
      phone: phone.trim(),
      default_address: {
        street: street.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pinCode: pinCode.trim(),
      },
    });

    setSaving(false);
    setSaveMessage(res.message || 'Saved.');
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  if (!isAuthConfigured || loading || !user) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-20 text-center text-xs text-brand-muted">
        {loading ? 'Loading account...' : 'Redirecting to sign in...'}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-10">
      <Seo title="My Account" description="Manage your BENNYZ saved address and view order history." />

      <div className="border-b border-brand-border pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold block">
            BENNYZ Account
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-brand-ivory mt-1">
            {fullName || 'My Account'}
          </h1>
          <p className="text-xs text-brand-muted mt-1">{user.email}</p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center gap-2 px-4 py-2.5 border border-brand-gold/35 bg-brand-card rounded text-xs uppercase tracking-[0.14em] text-brand-ivory hover:border-brand-gold transition-colors self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5 text-brand-gold" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <section className="lg:col-span-5 bg-brand-card border border-brand-gold/30 rounded-xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2 border-b border-brand-border pb-3">
            <UserIcon className="w-4 h-4 text-brand-gold" />
            <h2 className="text-xs font-mono uppercase tracking-[0.16em] font-semibold text-brand-gold">
              Profile &amp; Saved Address
            </h2>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3 py-2 text-xs text-brand-ivory focus:outline-none focus:border-brand-gold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted">
                Mobile (+91)
              </label>
              <input
                type="tel"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3 py-2 text-xs text-brand-ivory focus:outline-none focus:border-brand-gold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted">
                Street Address
              </label>
              <input
                type="text"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="House/Flat No., Street"
                className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3 py-2 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted">
                  City
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3 py-2 text-xs text-brand-ivory focus:outline-none focus:border-brand-gold"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted">
                  PIN Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setPinCode(val);
                    if (val.length === 6) {
                      void fetchIndianPinCode(val).then((res) => {
                        if (res.valid) {
                          if (res.city) setCity(res.city);
                          if (res.state) setStateName(res.state);
                        }
                      });
                    }
                  }}
                  className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3 py-2 text-xs font-mono text-brand-ivory focus:outline-none focus:border-brand-gold"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted">
                State
              </label>
              <input
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="e.g. Maharashtra"
                className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3 py-2 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
              />
            </div>

            {saveMessage && (
              <div className="flex items-center gap-2 text-xs text-brand-gold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{saveMessage}</span>
              </div>
            )}

            <button type="submit" disabled={saving} className="w-full bennyz-btn-primary py-3 disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Details'}
            </button>
          </form>
        </section>

        <section className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between border-b border-brand-gold/25 pb-3">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-brand-gold" />
              <h2 className="text-xs font-mono uppercase tracking-[0.16em] font-semibold text-brand-gold">
                Order History
              </h2>
            </div>
            <span className="text-xs font-mono text-brand-muted">
              {orders.length} {orders.length === 1 ? 'order' : 'orders'}
            </span>
          </div>

          {ordersLoading ? (
            <div className="bg-brand-card border border-brand-gold/25 rounded-xl p-8 text-xs text-brand-muted">
              Loading your orders...
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-brand-card border border-brand-gold/25 rounded-xl p-10 text-center space-y-4">
              <p className="text-sm font-medium text-brand-ivory">No orders placed yet</p>
              <p className="text-xs text-brand-muted">
                Your confirmed UPI, card, net banking, and COD orders will appear here.
              </p>
              <Link to="/shop" className="bennyz-btn-primary">
                <span>Explore Shop</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div key={order.id} className="bg-brand-card border border-brand-gold/30 rounded-xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-border pb-3 text-xs">
                    <div>
                      <span className="font-mono font-semibold text-brand-gold block">
                        {order.order_number}
                      </span>
                      <span className="text-[11px] text-brand-muted">
                        {new Date(order.created_at).toLocaleDateString('en-IN', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[10px] font-mono uppercase">
                      <span className="px-2 py-0.5 bg-brand-bg border border-brand-gold/30 text-brand-ivory rounded">
                        {order.payment_method} · {order.payment_status}
                      </span>
                      <span className="px-2 py-0.5 bg-brand-burgundy text-brand-ivory rounded">
                        {order.order_status}
                      </span>
                    </div>
                  </div>

                  <div className="divide-y divide-brand-border/60 text-xs">
                    {order.order_items?.map((item) => (
                      <div key={item.id} className="py-2 flex justify-between gap-4">
                        <span className="text-brand-ivory">
                          {item.product_name}{' '}
                          <span className="text-brand-muted">
                            ({item.color_name}, {item.size}) × {item.quantity}
                          </span>
                        </span>
                        <span className="font-medium text-brand-gold shrink-0">
                          {formatPrice(item.line_total)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-brand-border flex flex-wrap justify-between items-center gap-3 text-xs">
                    <span className="font-semibold text-brand-ivory">
                      Order Total: <span className="text-brand-gold">{formatPrice(order.total)}</span>
                    </span>
                    <div className="flex flex-wrap items-center gap-3">
                      {authProvider !== 'shopify' && (
                        <>
                          <Link
                            to={`/track-order?order=${encodeURIComponent(order.order_number)}`}
                            className="text-[11px] uppercase tracking-[0.12em] text-brand-ivory underline hover:text-brand-gold"
                          >
                            Track Order
                          </Link>
                          <Link
                            to={`/invoice/${encodeURIComponent(order.order_number)}`}
                            className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.12em] text-brand-gold underline hover:text-brand-ivory"
                          >
                            <FileText className="w-3 h-3" />
                            <span>Invoice</span>
                          </Link>
                        </>
                      )}

                      {isOrderCancellationEligible(order.order_status) ? (
                        cancelRequested[order.order_number] ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-amber-400/35 bg-amber-500/10 text-[10px] font-mono uppercase tracking-[0.12em] text-brand-gold">
                            Cancellation Requested
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setCancelTargetId((prev) => (prev === order.id ? null : order.id));
                              setCancelReason(CANCELLATION_REASONS[0]);
                              setCancelNote('');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-rose-400/40 text-[10px] font-mono uppercase tracking-[0.12em] text-rose-300 hover:bg-rose-500/15 transition-colors"
                          >
                            <XCircle className="w-3 h-3" />
                            <span>Request Cancellation</span>
                          </button>
                        )
                      ) : (
                        <Link
                          to="/returns-and-refunds"
                          className="text-[11px] text-brand-muted underline hover:text-brand-gold"
                        >
                          Returns &amp; Refunds
                        </Link>
                      )}
                    </div>
                  </div>

                  {cancelTargetId === order.id && (
                    <div className="p-4 bg-brand-bg border border-rose-400/30 rounded-lg space-y-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-rose-300 font-semibold">
                          Cancel Order {order.order_number}
                        </span>
                        <button
                          type="button"
                          onClick={() => setCancelTargetId(null)}
                          className="text-[11px] text-brand-muted hover:text-brand-ivory"
                        >
                          Close
                        </button>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-mono uppercase tracking-[0.12em] text-brand-muted block">
                          Reason
                        </label>
                        <select
                          value={cancelReason}
                          onChange={(e) => setCancelReason(e.target.value)}
                          className="w-full bg-brand-card border border-brand-gold/30 rounded px-3 py-2 text-xs text-brand-ivory focus:outline-none focus:border-brand-gold"
                        >
                          {CANCELLATION_REASONS.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-mono uppercase tracking-[0.12em] text-brand-muted block">
                          Note (Optional)
                        </label>
                        <input
                          type="text"
                          maxLength={200}
                          value={cancelNote}
                          onChange={(e) => setCancelNote(e.target.value)}
                          placeholder="Any extra details for our support team..."
                          className="w-full bg-brand-card border border-brand-gold/30 rounded px-3 py-2 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => handleSubmitCancellation(order.order_number)}
                          className="px-4 py-2 rounded bg-rose-500/90 hover:bg-rose-500 text-white text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors"
                        >
                          Send Cancellation Request
                        </button>
                        <Link
                          to={`/contact?topic=${encodeURIComponent('Order Cancellation')}&order=${encodeURIComponent(
                            order.order_number
                          )}${user?.email ? `&email=${encodeURIComponent(user.email)}` : ''}${
                            fullName ? `&name=${encodeURIComponent(fullName)}` : ''
                          }`}
                          className="px-3.5 py-2 rounded border border-brand-gold/35 text-[11px] text-brand-ivory hover:border-brand-gold transition-colors"
                        >
                          Open Contact Form
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
