import React from 'react';
import { Link } from 'react-router-dom';
import { BRAND_CONFIG } from '../data/siteConfig';
import { Seo } from '../components/Seo';

interface PolicyShellProps {
  eyebrow: string;
  title: string;
  description: string;
  updatedNote: string;
  children: React.ReactNode;
}

const PolicyShell: React.FC<PolicyShellProps> = ({
  eyebrow,
  title,
  description,
  updatedNote,
  children,
}) => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
    <Seo title={title} description={description} />
    <div className="space-y-2 border-b border-brand-gold/25 pb-6">
      <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold block">
        {eyebrow}
      </span>
      <h1 className="font-display text-3xl sm:text-5xl font-semibold text-brand-ivory">
        {title}
      </h1>
      <p className="text-[11px] font-mono text-brand-muted">{updatedNote}</p>
    </div>

    <div className="bg-brand-card border border-brand-gold/30 rounded-xl p-6 sm:p-10 space-y-6 text-xs sm:text-sm text-brand-muted leading-relaxed [&_h2]:text-brand-gold [&_a]:text-brand-gold [&_code]:text-brand-gold">
      {children}
    </div>
  </div>
);

export const ShippingPolicy: React.FC = () => (
  <PolicyShell
    eyebrow="BENNYZ Policy"
    title="Shipping Policy"
    description="BENNYZ shipping policy for orders across India."
    updatedNote="Shipping across India — verify final courier SLAs with brand prior to launch"
  >
    <div className="space-y-2">
      <h2 className="text-xs font-mono uppercase tracking-[0.14em] font-semibold">
        1. Order Processing
      </h2>
      <p>
        Orders placed on BENNYZ are prepared for dispatch from {BRAND_CONFIG.city} on business days (Monday to Saturday, excluding public holidays). Processing times may adjust during new collection launches.
      </p>
    </div>
    <div className="space-y-2">
      <h2 className="text-xs font-mono uppercase tracking-[0.14em] font-semibold">
        2. Shipping Fees
      </h2>
      <p>
        Orders totaling ₹1,998 or more qualify for complimentary standard shipping across India. Orders under ₹1,998 carry a standard ₹99 shipping fee.
      </p>
    </div>
    <div className="space-y-2">
      <h2 className="text-xs font-mono uppercase tracking-[0.14em] font-semibold">
        3. Estimated Delivery Windows
      </h2>
      <p>
        Delivery timelines across serviceable Indian PIN codes depend on courier partner schedules and destination city. Use the PIN code checker on any product page for an estimate.
      </p>
    </div>
    <div className="space-y-2">
      <h2 className="text-xs font-mono uppercase tracking-[0.14em] font-semibold">
        4. Tracking &amp; Support
      </h2>
      <p>
        Once dispatched, tracking details are shared via email and available on our{' '}
        <Link to="/track-order" className="underline">Track Order</Link> page. For delivery questions, reach out via{' '}
        <Link to="/contact" className="underline">{BRAND_CONFIG.supportEmail}</Link>.
      </p>
    </div>
  </PolicyShell>
);

export const ReturnsPolicy: React.FC = () => (
  <PolicyShell
    eyebrow="BENNYZ Policy"
    title="Returns and Refunds"
    description="BENNYZ returns, size exchanges, and refund guidelines."
    updatedNote="Editable store policy template — confirm exact return window prior to launch"
  >
    <div className="space-y-2">
      <h2 className="text-xs font-mono uppercase tracking-[0.14em] font-semibold">
        1. Return &amp; Exchange Eligibility
      </h2>
      <p>
        Items must be unworn, unwashed, free of perfume or stains, and returned with original tags and packaging intact.
      </p>
    </div>
    <div className="space-y-2">
      <h2 className="text-xs font-mono uppercase tracking-[0.14em] font-semibold">
        2. Size Exchanges
      </h2>
      <p>
        If your tee does not fit as expected, you may request a size exchange by contacting{' '}
        <Link to="/contact" className="underline">{BRAND_CONFIG.supportEmail}</Link>{' '}
        with your order reference and requested size (S–XXL).
      </p>
    </div>
    <div className="space-y-2">
      <h2 className="text-xs font-mono uppercase tracking-[0.14em] font-semibold">
        3. Refunds
      </h2>
      <p>
        Approved refunds for prepaid orders are issued back to the original payment method after quality inspection of the returned garment.
      </p>
    </div>
    <div className="space-y-2">
      <h2 className="text-xs font-mono uppercase tracking-[0.14em] font-semibold">
        4. Damaged or Incorrect Items
      </h2>
      <p>
        If you receive a defective or incorrect item, contact us promptly with photos of the product and outer packaging so we can assist you.
      </p>
    </div>
    <div className="space-y-2">
      <h2 className="text-xs font-mono uppercase tracking-[0.14em] font-semibold">
        5. Order Cancellations
      </h2>
      <p>
        Orders can be requested for cancellation prior to dispatch directly from your{' '}
        <Link to="/account" className="underline">My Account</Link> page (Order History) or via{' '}
        <Link to="/contact?topic=Order+Cancellation" className="underline">{BRAND_CONFIG.supportEmail}</Link>{' '}
        with your order number. Once an order has shipped, cancellation is no longer available and return/exchange terms apply after delivery.
      </p>
    </div>
  </PolicyShell>
);

export const PrivacyPolicy: React.FC = () => (
  <PolicyShell
    eyebrow="BENNYZ Legal"
    title="Privacy Policy"
    description="How BENNYZ collects and protects customer information."
    updatedNote="Editable privacy notice — review with legal counsel prior to production launch"
  >
    <div className="space-y-2">
      <h2 className="text-xs font-mono uppercase tracking-[0.14em] font-semibold">
        1. Information We Collect
      </h2>
      <p>
        When you browse or place an order on BENNYZ, we collect only the information necessary to prepare and deliver your order, such as your name, email address, phone number, and shipping address.
      </p>
    </div>
    <div className="space-y-2">
      <h2 className="text-xs font-mono uppercase tracking-[0.14em] font-semibold">
        2. Local Browser Storage
      </h2>
      <p>
        Your shopping bag items are stored locally in your browser (<code className="font-mono">localStorage</code>) so your selection persists across page reloads.
      </p>
    </div>
    <div className="space-y-2">
      <h2 className="text-xs font-mono uppercase tracking-[0.14em] font-semibold">
        3. Payment Security
      </h2>
      <p>
        Online payments are processed exclusively through PCI-DSS compliant payment gateways (Razorpay or Shopify Checkout when enabled). BENNYZ never stores card numbers or CVV data on its own servers.
      </p>
    </div>
    <div className="space-y-2">
      <h2 className="text-xs font-mono uppercase tracking-[0.14em] font-semibold">
        4. Contact
      </h2>
      <p>
        For privacy requests, write to {BRAND_CONFIG.supportEmail} ({BRAND_CONFIG.city}).
      </p>
    </div>
  </PolicyShell>
);
