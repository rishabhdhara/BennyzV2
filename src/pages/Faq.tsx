import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Seo } from '../components/Seo';

const FAQ_ITEMS = [
  {
    q: 'What sizes does BENNYZ offer?',
    a: 'All BENNYZ tees are offered in sizes S, M, L, XL, and XXL. Exact garment measurement specs are published in the Size Guide once finalized for each drop.',
  },
  {
    q: 'Where does BENNYZ ship?',
    a: 'We currently offer shipping across India. Orders of ₹1,998 or more qualify for complimentary standard shipping; orders below ₹1,998 carry a ₹99 shipping fee.',
  },
  {
    q: 'What payment methods are accepted?',
    a: 'Cash on Delivery (subject to eligibility limits) is supported, alongside Razorpay online payments (UPI, cards, and net banking) when online checkout is active.',
  },
  {
    q: 'Can I cancel an order I placed?',
    a: 'Yes — before your order is dispatched, open My Account → Order History and click Request Cancellation on that order (or email bennyzclothing@gmail.com with your order number). Once shipped, return and size-exchange policies apply after delivery.',
  },
  {
    q: 'What is your return and exchange policy?',
    a: 'Unworn, unwashed tees with original tags and packaging intact are eligible for size exchanges or returns as outlined on our Returns and Refunds page.',
  },
  {
    q: 'How do I care for BENNYZ graphic tees?',
    a: 'Machine wash cold inside out with similar colours using mild detergent, avoid bleach, line dry in shade, and iron on reverse away from printed artwork.',
  },
  {
    q: 'How can I track my order?',
    a: 'Use your BENNYZ order number and the email or 10-digit mobile number used at checkout on our Track Order page.',
  },
];

export const Faq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      <Seo
        title="Frequently Asked Questions"
        description="Answers on BENNYZ sizing, shipping across India, payment methods, garment care, and order tracking."
      />

      <div className="space-y-2 border-b border-brand-gold/25 pb-6">
        <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold block">
          Support
        </span>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-brand-ivory">
          Frequently Asked Questions
        </h1>
        <p className="text-xs sm:text-sm text-brand-muted">
          Quick answers about sizing, care, shipping across India, and orders.
        </p>
      </div>

      <div className="divide-y divide-brand-border border border-brand-gold/30 bg-brand-card rounded-xl overflow-hidden">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.q} className="p-5">
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                aria-expanded={isOpen}
                className="w-full flex justify-between items-center text-left gap-4 text-xs sm:text-sm font-semibold text-brand-ivory hover:text-brand-gold transition-colors"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180 text-brand-gold' : ''}`}
                />
              </button>
              {isOpen && (
                <p className="mt-3 text-xs sm:text-sm text-brand-muted leading-relaxed">
                  {item.a}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="p-6 bg-brand-bg-2 border border-brand-gold/30 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
        <span className="text-brand-ivory">Still have a question about a piece or order?</span>
        <Link to="/contact" className="bennyz-btn-primary py-2.5 px-5">
          Contact Us
        </Link>
      </div>
    </div>
  );
};
