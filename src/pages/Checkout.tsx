import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useCommerce } from '../context/CommerceContext';
import { formatPrice, fetchIndianPinCode } from '../utils/formatters';
import { loadRazorpayScript, RazorpaySuccessResponse } from '../utils/razorpay';
import { PaymentMethod, ShippingAddress } from '../types';
import { Seo } from '../components/Seo';
import {
  ArrowRight,
  CheckCircle2,
  Info,
  CreditCard,
  Smartphone,
  Landmark,
  Banknote,
  AlertCircle,
  Lock,
  FileText,
  Package,
} from 'lucide-react';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Delhi NCR',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu & Kashmir', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab',
  'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

const ENV_RAZORPAY_KEY_ID = (import.meta.env.VITE_RAZORPAY_KEY_ID as string | undefined)?.trim() || '';

interface OrderConfirmation {
  orderId: string;
  invoiceNumber: string;
  paymentId?: string;
  razorpayOrderId?: string;
  date: string;
  address: ShippingAddress;
  billingAddress: ShippingAddress;
  customerGstin: string;
  items: ReturnType<typeof useCart>['cart'];
  subtotal: number;
  discount: number;
  shippingFee: number;
  taxableAmount: number;
  taxAmount: number;
  gstRatePercent: number;
  total: number;
  paymentMethod: PaymentMethod;
}

export const Checkout: React.FC = () => {
  const { cart, subtotal, discount, discountCode, shippingFee, total, clearCart, checkoutUrl, cartLoading, cartError, refreshShopifyCart } = useCart();
  const { provider } = useCommerce();
  const { user, session, profile } = useAuth();
  const navigate = useNavigate();

  const [razorpayKeyId, setRazorpayKeyId] = useState<string>(ENV_RAZORPAY_KEY_ID);
  const [razorpayMode, setRazorpayMode] = useState<'cod_only' | 'test' | 'live'>(
    ENV_RAZORPAY_KEY_ID
      ? ENV_RAZORPAY_KEY_ID.startsWith('rzp_test_')
        ? 'test'
        : 'live'
      : 'cod_only'
  );

  // Check server payment readiness (/api/payment-config)
  useEffect(() => {
    fetch('/api/payment-config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.razorpayEnabled && data?.keyId) {
          setRazorpayKeyId(data.keyId);
          setRazorpayMode(data.mode === 'test' ? 'test' : 'live');
        } else {
          setRazorpayKeyId('');
          setRazorpayMode('cod_only');
        }
      })
      .catch(() => {
        // Static preview without /api/ runtime — keep ENV fallback
      });
  }, []);

  const isRazorpayConfigured = Boolean(razorpayKeyId);
  const isTestModeKey = razorpayMode === 'test';

  const [address, setAddress] = useState<ShippingAddress>({
    fullName: '',
    email: '',
    phone: '',
    street: '',
    apartment: '',
    city: '',
    state: 'Maharashtra',
    pinCode: '',
  });

  const [sameBillingAddress, setSameBillingAddress] = useState(true);
  const [billingAddress, setBillingAddress] = useState<ShippingAddress>({
    fullName: '',
    email: '',
    phone: '',
    street: '',
    apartment: '',
    city: '',
    state: 'Maharashtra',
    pinCode: '',
  });
  const [customerGstin, setCustomerGstin] = useState('');

  useEffect(() => {
    if (!user && !profile) return;
    setAddress((prev) => ({
      ...prev,
      fullName: prev.fullName || profile?.full_name || (user?.user_metadata?.full_name as string) || '',
      email: prev.email || user?.email || '',
      phone: prev.phone || profile?.phone || (user?.user_metadata?.phone as string) || '',
      street: prev.street || profile?.default_address?.street || '',
      city: prev.city || profile?.default_address?.city || '',
      state: prev.state || profile?.default_address?.state || 'Maharashtra',
      pinCode: prev.pinCode || profile?.default_address?.pinCode || '',
    }));
  }, [user, profile]);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    ENV_RAZORPAY_KEY_ID ? 'upi' : 'cod'
  );

  // When Razorpay is unavailable, restrict selection to Cash on Delivery
  useEffect(() => {
    if (!isRazorpayConfigured && paymentMethod !== 'cod') {
      setPaymentMethod('cod');
    }
  }, [isRazorpayConfigured, paymentMethod]);

  const [pinFeedback, setPinFeedback] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<OrderConfirmation | null>(null);

  const gstRatePercent = 5;
  const taxableAmount = Number((total / (1 + gstRatePercent / 100)).toFixed(2));
  const taxAmount = Number((total - taxableAmount).toFixed(2));

  const latestPinRef = useRef('');

  const handlePinChange = (pin: string) => {
    const val = pin.replace(/\D/g, '').slice(0, 6);
    latestPinRef.current = val;
    setAddress((prev) => ({ ...prev, pinCode: val }));

    if (val.length === 6) {
      setPinFeedback('Looking up PIN code location...');
      void fetchIndianPinCode(val).then((res) => {
        if (latestPinRef.current !== val) return;
        if (res.valid) {
          const areaCity =
            res.area && res.city && res.area.toLowerCase() !== res.city.toLowerCase()
              ? `${res.area}, ${res.city}`
              : res.city || res.area || '';
          setPinFeedback(`${areaCity}, ${res.state} — ${res.deliveryDays}`);
          setAddress((prev) => ({
            ...prev,
            city: res.city || prev.city,
            state: res.state || prev.state,
          }));
        } else {
          setPinFeedback(res.message || 'Invalid 6-digit PIN code');
        }
      });
    } else {
      setPinFeedback(null);
    }
  };

  const buildSerializedItems = () =>
    cart.map((item) => ({
      productId: item.productId,
      size: item.size,
      colorCode: item.color.code,
      colorName: item.color.name,
      fit: item.collection,
      quantity: item.quantity,
    }));

  const buildAuthHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (session?.access_token) {
      headers.Authorization = `Bearer ${session.access_token}`;
    }
    return headers;
  };

  const resolvedBillingAddress = sameBillingAddress ? address : billingAddress;

  const finalizeOrderScreen = (params: {
    orderId: string;
    invoiceNumber: string;
    paymentId?: string;
    razorpayOrderId?: string;
  }) => {
    const summary: OrderConfirmation = {
      orderId: params.orderId,
      invoiceNumber: params.invoiceNumber,
      paymentId: params.paymentId,
      razorpayOrderId: params.razorpayOrderId,
      date: new Date().toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      address: { ...address },
      billingAddress: { ...resolvedBillingAddress },
      customerGstin: customerGstin.trim().toUpperCase(),
      items: [...cart],
      subtotal,
      discount,
      shippingFee,
      taxableAmount,
      taxAmount,
      gstRatePercent,
      total,
      paymentMethod,
    };

    setCompletedOrder(summary);
    clearCart();
    setIsSubmitting(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCodOrder = async () => {
    const res = await fetch('/api/cod-order', {
      method: 'POST',
      headers: buildAuthHeaders(),
      body: JSON.stringify({
        items: buildSerializedItems(),
        discountCode,
        customerGstin: customerGstin.trim().toUpperCase(),
        billingAddress: resolvedBillingAddress,
        address,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Could not confirm Cash on Delivery order.');
    }

    finalizeOrderScreen({
      orderId: data.orderNumber,
      invoiceNumber: data.invoiceNumber || `INV-BZ-${data.orderNumber.slice(-6)}`,
    });
  };

  const handleRazorpayOrder = async () => {
    const scriptLoaded = await loadRazorpayScript();
    if (!scriptLoaded || !window.Razorpay || !razorpayKeyId) {
      throw new Error('Could not load Razorpay Checkout SDK. Check your connection and try again.');
    }

    const orderRes = await fetch('/api/create-order', {
      method: 'POST',
      headers: buildAuthHeaders(),
      body: JSON.stringify({
        items: buildSerializedItems(),
        discountCode,
        customerGstin: customerGstin.trim().toUpperCase(),
        billingAddress: resolvedBillingAddress,
        address,
      }),
    });

    const orderData = await orderRes.json().catch(() => ({}));
    if (!orderRes.ok || !orderData.orderId) {
      throw new Error(orderData.error || 'Unable to initialize Razorpay order on server.');
    }

    const rzp = new window.Razorpay({
      key: razorpayKeyId,
      amount: orderData.amount,
      currency: orderData.currency || 'INR',
      name: 'BENNYZ',
      description: 'BENNYZ — WEAR THE VIBES',
      order_id: orderData.orderId,
      prefill: {
        name: address.fullName,
        email: address.email,
        contact: `+91${address.phone}`,
      },
      method: {
        upi: true,
        card: true,
        netbanking: true,
      },
      theme: {
        color: '#07180F',
      },
      handler: async (response: RazorpaySuccessResponse) => {
        try {
          const verifyRes = await fetch('/api/verify-payment', {
            method: 'POST',
            headers: buildAuthHeaders(),
            // Only the provider IDs are sent; the server uses its own stored order snapshot.
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });

          const verifyData = await verifyRes.json().catch(() => ({}));
          if (!verifyRes.ok || !verifyData.verified) {
            setCheckoutError(
              verifyData.error ||
                'Payment could not be verified on server. Please contact support with your payment ID.'
            );
            setIsSubmitting(false);
            return;
          }

          finalizeOrderScreen({
            orderId: verifyData.orderNumber,
            invoiceNumber: verifyData.invoiceNumber || `INV-BZ-${verifyData.orderNumber.slice(-6)}`,
            paymentId: verifyData.razorpayPaymentId,
            razorpayOrderId: verifyData.razorpayOrderId,
          });
        } catch (err) {
          setCheckoutError(
            err instanceof Error ? err.message : 'Error verifying payment on server.'
          );
          setIsSubmitting(false);
        }
      },
      modal: {
        ondismiss: () => {
          setIsSubmitting(false);
        },
      },
    });

    rzp.on('payment.failed', (failure) => {
      setCheckoutError(failure?.error?.description || 'Payment failed. Please try again.');
      setIsSubmitting(false);
    });

    rzp.open();
  };

  const handleSubmitCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);

    if (cart.length === 0) {
      navigate('/shop');
      return;
    }

    if (address.phone.length !== 10) {
      setCheckoutError('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (address.pinCode.length !== 6) {
      setCheckoutError('Please enter a valid 6-digit PIN code.');
      return;
    }

    if (!isRazorpayConfigured && paymentMethod !== 'cod') {
      setCheckoutError('Online payments are not available yet. Please select Cash on Delivery.');
      return;
    }

    setIsSubmitting(true);

    try {
      if (paymentMethod === 'cod') {
        await handleCodOrder();
      } else {
        await handleRazorpayOrder();
      }
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Checkout failed. Please try again.');
      setIsSubmitting(false);
    }
  };

  if (provider === 'shopify') {
    const handleShopifyCheckout = async () => {
      const latestUrl = (await refreshShopifyCart()) || checkoutUrl;
      if (latestUrl) {
        window.location.assign(latestUrl);
      }
    };

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
        <Seo title="Checkout" description="Continue to Shopify secure checkout for your BENNYZ order." />
        <div className="bg-brand-card border border-brand-gold/35 rounded-xl p-6 sm:p-10 space-y-6">
          <div className="space-y-2 border-b border-brand-border pb-4">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold block">
              Shopify Hosted Checkout
            </span>
            <h1 className="font-display text-3xl font-semibold text-brand-ivory">
              Ready to Checkout
            </h1>
            <p className="text-xs text-brand-muted">
              Your bag is synced with Shopify. Click below to complete shipping and payment on Shopify&apos;s secure checkout.
            </p>
          </div>

          {cartError && (
            <div className="bg-brand-burgundy/45 border border-brand-burgundy rounded-lg p-3.5 text-xs text-brand-ivory">
              {cartError}
            </div>
          )}

          {cart.length === 0 ? (
            <div className="py-8 text-center space-y-4">
              <p className="text-xs text-brand-muted">Your bag is currently empty.</p>
              <Link to="/shop" className="bennyz-btn-primary">
                <span>Browse Shop</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <>
              <div className="divide-y divide-brand-border">
                {cart.map((item) => (
                  <div key={item.id} className="py-3 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <img
                        src={item.image}
                        alt={item.name}
                        width={48}
                        height={56}
                        className="w-12 h-14 object-cover border border-brand-gold/25 rounded-sm bg-brand-bg"
                      />
                      <div>
                        <p className="font-medium text-brand-ivory">{item.name}</p>
                        <p className="text-[11px] text-brand-muted">
                          {item.color.name} · Size {item.size} · Qty {item.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="font-semibold text-brand-gold">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-brand-border text-sm font-semibold text-brand-ivory">
                <span>Subtotal</span>
                <span className="text-brand-gold">{formatPrice(subtotal)}</span>
              </div>

              <button
                type="button"
                disabled={cartLoading}
                onClick={handleShopifyCheckout}
                className="w-full bennyz-btn-primary py-4 disabled:opacity-50"
              >
                <Lock className="w-4 h-4" />
                <span>{cartLoading ? 'Verifying Cart...' : 'Continue to Shopify Checkout'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  if (completedOrder) {
    const invoiceUrl = `/invoice/${encodeURIComponent(completedOrder.orderId)}?contact=${encodeURIComponent(completedOrder.address.email)}`;
    const trackUrl = `/track-order?order=${encodeURIComponent(completedOrder.orderId)}&contact=${encodeURIComponent(completedOrder.address.email)}`;

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
        <Seo title="Order Confirmed" description="Your BENNYZ order confirmation and invoice." />
        <div className="bg-brand-card border border-brand-gold/35 rounded-xl p-6 sm:p-10 space-y-8">
          <div className="text-center space-y-3 pb-6 border-b border-brand-border">
            <CheckCircle2 className="w-10 h-10 text-brand-gold mx-auto" />
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold block">
              Order Confirmed
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-brand-ivory">
              Thank You for Your Order
            </h1>
            <p className="text-xs text-brand-muted max-w-md mx-auto leading-relaxed">
              Confirmation and billing details generated for {completedOrder.address.email}.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-brand-bg border border-brand-gold/25 rounded-lg text-xs">
            <div>
              <span className="text-[10px] font-mono text-brand-muted uppercase block">Order ID</span>
              <strong className="text-brand-gold font-mono">{completedOrder.orderId}</strong>
            </div>
            <div>
              <span className="text-[10px] font-mono text-brand-muted uppercase block">Invoice No.</span>
              <strong className="text-brand-ivory font-mono">{completedOrder.invoiceNumber}</strong>
            </div>
            <div>
              <span className="text-[10px] font-mono text-brand-muted uppercase block">Method</span>
              <span className="text-brand-ivory uppercase font-medium">{completedOrder.paymentMethod}</span>
            </div>
            <div>
              <span className="text-[10px] font-mono text-brand-muted uppercase block">Total</span>
              <strong className="text-brand-gold">{formatPrice(completedOrder.total)}</strong>
            </div>
          </div>

          {completedOrder.paymentId && (
            <div className="p-3 bg-brand-bg border border-brand-gold/35 rounded text-xs text-brand-ivory font-mono flex flex-wrap justify-between gap-2">
              <span>Razorpay Payment ID: {completedOrder.paymentId}</span>
              {completedOrder.razorpayOrderId && <span>Order Ref: {completedOrder.razorpayOrderId}</span>}
            </div>
          )}

          <div className="space-y-3">
            <h2 className="text-xs font-mono uppercase tracking-[0.14em] text-brand-gold">
              Billed Items ({completedOrder.items.length})
            </h2>
            <div className="divide-y divide-brand-border border-y border-brand-border">
              {completedOrder.items.map((it) => (
                <div key={it.id} className="py-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <img
                      src={it.image}
                      alt={it.name}
                      width={48}
                      height={56}
                      className="w-12 h-14 object-cover border border-brand-gold/25 bg-brand-bg rounded-sm"
                    />
                    <div>
                      <h3 className="font-medium text-brand-ivory">{it.name}</h3>
                      <p className="text-[11px] text-brand-muted">
                        {it.color.name} · Size {it.size} · Qty {it.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="font-semibold text-brand-gold">
                    {formatPrice(it.price * it.quantity)}
                  </span>
                </div>
              ))}
            </div>
            <div className="text-[11px] text-brand-muted flex flex-wrap justify-between gap-2 pt-1">
              <span>Taxable Value: {formatPrice(completedOrder.taxableAmount)}</span>
              <span>GST ({completedOrder.gstRatePercent}% incl.): ₹{completedOrder.taxAmount.toFixed(2)}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link to={invoiceUrl} className="bennyz-btn-primary py-3.5">
              <FileText className="w-4 h-4" />
              <span>View / Print Invoice</span>
            </Link>
            <Link to={trackUrl} className="bennyz-btn-outline py-3.5">
              <Package className="w-4 h-4" />
              <span>Track Order</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      <Seo title="Checkout" description="Complete your BENNYZ order with Cash on Delivery or Razorpay." />

      <div className="border-b border-brand-gold/25 pb-4">
        <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold block">
          BENNYZ Checkout
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-brand-ivory mt-1">
          Shipping &amp; Payment
        </h1>
      </div>

      {/* Payment Status Banner */}
      {isRazorpayConfigured ? (
        <div className="bg-brand-card border border-brand-gold/30 rounded-xl p-4 flex items-start gap-3 text-xs">
          <Lock className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-mono uppercase tracking-[0.14em] text-[10px] font-semibold text-brand-ivory">
              {isTestModeKey
                ? 'Razorpay Test Mode Active (UPI / Cards / Net Banking)'
                : 'Razorpay Checkout Enabled (UPI / Cards / Net Banking)'}
            </p>
            <p className="text-brand-muted leading-relaxed">
              {isTestModeKey
                ? 'Test mode active. In the Razorpay popup, choose UPI and test using success@razorpay without charging real funds.'
                : 'Secured by Razorpay Checkout with server-side order creation, signature verification, and automated invoice generation.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-brand-card border border-brand-gold/30 rounded-xl p-4 flex items-start gap-3 text-xs">
          <Info className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-mono uppercase tracking-[0.14em] text-[10px] font-semibold text-brand-ivory">
              Online payments are not available yet
            </p>
            <p className="text-brand-muted leading-relaxed">
              Cash on Delivery (COD) is available for eligible orders across India.
            </p>
          </div>
        </div>
      )}

      {checkoutError && (
        <div className="bg-brand-burgundy/45 border border-brand-burgundy rounded-xl p-4 flex items-start gap-3 text-xs text-brand-ivory">
          <AlertCircle className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
          <span>{checkoutError}</span>
        </div>
      )}

      {cart.length === 0 ? (
        <div className="bg-brand-card border border-brand-gold/30 rounded-xl p-12 text-center space-y-4">
          <h2 className="font-display text-2xl font-semibold text-brand-ivory">Your bag is empty</h2>
          <p className="text-xs text-brand-muted">Add tees to your bag before opening checkout.</p>
          <Link to="/shop" className="bennyz-btn-primary">
            <span>Browse Tees</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <form onSubmit={handleSubmitCheckout} className="lg:col-span-7 space-y-6">
            {/* 1. Contact */}
            <div className="bg-brand-card border border-brand-gold/30 rounded-xl p-6 sm:p-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border pb-3">
                <h2 className="text-xs font-mono uppercase tracking-[0.16em] font-semibold text-brand-gold">
                  1. Contact Information
                </h2>
                {user ? (
                  <span className="text-[11px] text-brand-muted">Signed in as {user.email}</span>
                ) : (
                  <Link
                    to="/login?redirect=/checkout"
                    className="text-[11px] underline text-brand-gold hover:text-brand-ivory"
                  >
                    Sign in for faster checkout
                  </Link>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={address.fullName}
                    onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                    placeholder="Full name"
                    className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={address.email}
                    onChange={(e) => setAddress({ ...address, email: e.target.value })}
                    placeholder="you@example.com"
                    className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted">
                  Mobile Number *
                </label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 text-xs bg-brand-bg-2 border border-r-0 border-brand-gold/30 rounded-l text-brand-gold font-mono">
                    +91
                  </span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={address.phone}
                    onChange={(e) => setAddress({ ...address, phone: e.target.value.replace(/\D/g, '') })}
                    placeholder="10-digit number"
                    className="w-full bg-brand-bg border border-brand-gold/30 rounded-r px-3 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                  />
                </div>
              </div>
            </div>

            {/* 2. Shipping */}
            <div className="bg-brand-card border border-brand-gold/30 rounded-xl p-6 sm:p-8 space-y-4">
              <h2 className="text-xs font-mono uppercase tracking-[0.16em] font-semibold text-brand-gold border-b border-brand-border pb-3">
                2. Shipping Address
              </h2>
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted">
                  Street Address *
                </label>
                <input
                  type="text"
                  required
                  value={address.street}
                  onChange={(e) => setAddress({ ...address, street: e.target.value })}
                  placeholder="House/Flat No., Building, Street"
                  className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted">
                  Landmark / Area (Optional)
                </label>
                <input
                  type="text"
                  value={address.apartment}
                  onChange={(e) => setAddress({ ...address, apartment: e.target.value })}
                  placeholder="Apartment, suite, landmark"
                  className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted">
                    PIN Code *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={address.pinCode}
                    onChange={(e) => handlePinChange(e.target.value)}
                    placeholder="400001"
                    className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3 py-2.5 text-xs font-mono text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                  />
                  {pinFeedback && <p className="text-[10px] text-brand-gold">{pinFeedback}</p>}
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={address.city}
                    onChange={(e) => setAddress({ ...address, city: e.target.value })}
                    placeholder="Mumbai"
                    className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted">
                    State *
                  </label>
                  <select
                    value={address.state}
                    onChange={(e) => setAddress({ ...address, state: e.target.value })}
                    className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3 py-2.5 text-xs text-brand-ivory focus:outline-none focus:border-brand-gold"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* 3. Billing Information */}
            <div className="bg-brand-card border border-brand-gold/30 rounded-xl p-6 sm:p-8 space-y-4">
              <h2 className="text-xs font-mono uppercase tracking-[0.16em] font-semibold text-brand-gold border-b border-brand-border pb-3">
                3. Billing Details &amp; Invoice
              </h2>

              <label className="flex items-center gap-2.5 text-xs text-brand-ivory cursor-pointer">
                <input
                  type="checkbox"
                  checked={sameBillingAddress}
                  onChange={(e) => setSameBillingAddress(e.target.checked)}
                  className="accent-brand-gold"
                />
                <span>Billing address is the same as shipping address</span>
              </label>

              {!sameBillingAddress && (
                <div className="space-y-3 pt-2 border-t border-brand-border">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={billingAddress.fullName}
                      onChange={(e) =>
                        setBillingAddress({ ...billingAddress, fullName: e.target.value })
                      }
                      placeholder="Billing Name / Company *"
                      className="bg-brand-bg border border-brand-gold/30 rounded px-3 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                    />
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={billingAddress.phone}
                      onChange={(e) =>
                        setBillingAddress({
                          ...billingAddress,
                          phone: e.target.value.replace(/\D/g, ''),
                        })
                      }
                      placeholder="Billing Phone *"
                      className="bg-brand-bg border border-brand-gold/30 rounded px-3 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={billingAddress.street}
                    onChange={(e) =>
                      setBillingAddress({ ...billingAddress, street: e.target.value })
                    }
                    placeholder="Billing Street Address *"
                    className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={billingAddress.pinCode}
                      onChange={(e) =>
                        setBillingAddress({
                          ...billingAddress,
                          pinCode: e.target.value.replace(/\D/g, '').slice(0, 6),
                        })
                      }
                      placeholder="PIN Code *"
                      className="bg-brand-bg border border-brand-gold/30 rounded px-3 py-2.5 text-xs font-mono text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                    />
                    <input
                      type="text"
                      required
                      value={billingAddress.city}
                      onChange={(e) =>
                        setBillingAddress({ ...billingAddress, city: e.target.value })
                      }
                      placeholder="City *"
                      className="bg-brand-bg border border-brand-gold/30 rounded px-3 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                    />
                    <select
                      value={billingAddress.state}
                      onChange={(e) =>
                        setBillingAddress({ ...billingAddress, state: e.target.value })
                      }
                      className="bg-brand-bg border border-brand-gold/30 rounded px-3 py-2.5 text-xs text-brand-ivory focus:outline-none focus:border-brand-gold"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted">
                  Customer GSTIN (Optional — for business tax invoice)
                </label>
                <input
                  type="text"
                  maxLength={15}
                  value={customerGstin}
                  onChange={(e) => setCustomerGstin(e.target.value.toUpperCase())}
                  placeholder="e.g. 27ABCDE1234F1Z5"
                  className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3 py-2.5 text-xs font-mono uppercase text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                />
              </div>
            </div>

            {/* 4. Payment Method */}
            <div className="bg-brand-card border border-brand-gold/30 rounded-xl p-6 sm:p-8 space-y-4">
              <div className="flex items-center justify-between border-b border-brand-border pb-3">
                <h2 className="text-xs font-mono uppercase tracking-[0.16em] font-semibold text-brand-gold">
                  4. Payment Method
                </h2>
                <span className="text-[10px] font-mono uppercase text-brand-muted">
                  {isRazorpayConfigured ? 'Razorpay + COD' : 'COD Only'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { id: 'upi' as const, label: 'UPI (GPay / PhonePe / QR)', icon: Smartphone, online: true },
                  { id: 'card' as const, label: 'Credit / Debit Card', icon: CreditCard, online: true },
                  { id: 'netbanking' as const, label: 'Net Banking', icon: Landmark, online: true },
                  { id: 'cod' as const, label: 'Cash on Delivery', icon: Banknote, online: false },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const disabled = opt.online && !isRazorpayConfigured;
                  const active = paymentMethod === opt.id;
                  return (
                    <label
                      key={opt.id}
                      className={`p-3.5 border rounded-lg flex items-center justify-between transition-colors ${
                        disabled
                          ? 'border-brand-border/40 bg-brand-bg/40 opacity-50 cursor-not-allowed'
                          : active
                          ? 'border-brand-gold bg-brand-bg cursor-pointer'
                          : 'border-brand-border bg-brand-bg-2 cursor-pointer hover:border-brand-gold/60'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="payment"
                          disabled={disabled}
                          checked={active}
                          onChange={() => !disabled && setPaymentMethod(opt.id)}
                          className="accent-brand-gold"
                        />
                        <span className="text-xs font-medium text-brand-ivory">{opt.label}</span>
                      </div>
                      <Icon className="w-4 h-4 text-brand-gold shrink-0" />
                    </label>
                  );
                })}
              </div>
              <p className="text-[11px] text-brand-muted leading-relaxed">
                {paymentMethod === 'cod'
                  ? 'Pay in cash or UPI upon doorstep delivery (subject to server COD limit).'
                  : 'Complete payment securely inside the Razorpay popup using UPI, Card, or Net Banking.'}
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bennyz-btn-primary py-4 disabled:opacity-50"
            >
              <span>
                {isSubmitting
                  ? 'Processing...'
                  : paymentMethod === 'cod'
                  ? `Place COD Order (${formatPrice(total)})`
                  : `Pay ${formatPrice(total)} with Razorpay`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Order Summary & Tax Breakdown */}
          <div className="lg:col-span-5 bg-brand-card border border-brand-gold/35 rounded-xl p-6 sm:p-8 space-y-6 sticky top-24">
            <div className="flex justify-between items-center border-b border-brand-border pb-3">
              <h2 className="font-display text-2xl font-semibold text-brand-ivory">Billing Summary</h2>
              <Link to="/cart" className="text-[11px] uppercase tracking-[0.14em] text-brand-gold hover:underline">
                Edit Bag
              </Link>
            </div>

            <div className="divide-y divide-brand-border max-h-64 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      width={48}
                      height={56}
                      loading="lazy"
                      decoding="async"
                      className="w-12 h-14 object-cover border border-brand-gold/25 shrink-0 bg-brand-bg rounded-sm"
                    />
                    <div>
                      <h3 className="text-xs font-medium text-brand-ivory line-clamp-1">{item.name}</h3>
                      <p className="text-[11px] text-brand-muted">
                        {item.color.name} · {item.size} · Qty {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-brand-gold">
                    {formatPrice(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2 text-xs text-brand-muted border-t border-brand-border pt-4">
              <div className="flex justify-between">
                <span>Subtotal (incl. taxes)</span>
                <span className="font-medium text-brand-ivory">{formatPrice(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-brand-gold">
                  <span>Promo ({discountCode})</span>
                  <span>-{formatPrice(discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>{shippingFee === 0 ? 'Free' : formatPrice(shippingFee)}</span>
              </div>
              <div className="flex justify-between text-[11px] pt-1 border-t border-dashed border-brand-border">
                <span>Taxable Value</span>
                <span>₹{taxableAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span>Estimated GST ({gstRatePercent}% incl.)</span>
                <span>₹{taxAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-brand-border text-base font-semibold text-brand-ivory">
                <span>Total Payable</span>
                <span className="text-brand-gold">{formatPrice(total)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
