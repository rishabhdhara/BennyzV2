import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Mail, Clock, MapPin, ExternalLink } from 'lucide-react';
import { BRAND_CONFIG } from '../data/siteConfig';
import { Seo } from '../components/Seo';

const VALID_TOPICS = new Set([
  'Sizing & Fit',
  'Order Support',
  'Order Cancellation',
  'Returns & Exchanges',
  'General',
]);

export const Contact: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Sizing & Fit');
  const [message, setMessage] = useState('');
  const [mailtoNotice, setMailtoNotice] = useState(false);

  useEffect(() => {
    const qTopic = searchParams.get('topic') || '';
    const qOrder = (searchParams.get('order') || '').trim();
    const qEmail = (searchParams.get('email') || '').trim();
    const qName = (searchParams.get('name') || '').trim();

    if (VALID_TOPICS.has(qTopic)) {
      setTopic(qTopic);
    }
    if (qEmail) setEmail((prev) => prev || qEmail);
    if (qName) setName((prev) => prev || qName);
    if (qOrder) {
      setMessage((prev) =>
        prev
          ? prev
          : qTopic === 'Order Cancellation'
          ? `Order Number: ${qOrder}\nReason: \n\nPlease cancel this order before dispatch.`
          : `Order Number: ${qOrder}\n\n`
      );
    }
  }, [searchParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;

    const subject = encodeURIComponent(`[BENNYZ] ${topic} — ${name.trim()}`);
    const body = encodeURIComponent(
      `Name: ${name.trim()}\nReply-To: ${email.trim()}\nTopic: ${topic}\n\n${message.trim()}`
    );
    window.location.href = `mailto:${BRAND_CONFIG.supportEmail}?subject=${subject}&body=${body}`;
    setMailtoNotice(true);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      <Seo
        title="Contact Us"
        description="Get in touch with the BENNYZ studio in Mumbai, India for order support, sizing questions, and general inquiries."
      />

      <div className="space-y-2 border-b border-brand-gold/25 pb-6">
        <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-brand-gold block">
          Client Care
        </span>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-brand-ivory">
          Contact Us
        </h1>
        <p className="text-xs sm:text-sm text-brand-muted max-w-xl">
          Let&apos;s talk. Questions about sizing, orders, or upcoming releases? Reach our team directly by email.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5 bg-brand-card border border-brand-gold/30 rounded-xl p-6 sm:p-8 space-y-6">
          <h2 className="font-display text-2xl font-semibold text-brand-ivory">Studio Details</h2>

          <div className="space-y-4 text-xs text-brand-muted">
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-brand-ivory block">
                  Email
                </span>
                <a
                  href={`mailto:${BRAND_CONFIG.supportEmail}`}
                  className="text-brand-gold hover:underline inline-flex items-center gap-1"
                >
                  <span>{BRAND_CONFIG.supportEmail}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-brand-ivory block">
                  Location
                </span>
                <span>{BRAND_CONFIG.city}</span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-brand-ivory block">
                  Support Hours
                </span>
                <span>{BRAND_CONFIG.supportHours}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-brand-card border border-brand-gold/30 rounded-xl p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-brand-ivory">Compose an Email</h2>
          <p className="text-xs text-brand-muted leading-relaxed">
            Submitting this form opens your default email app pre-addressed to{' '}
            <a href={`mailto:${BRAND_CONFIG.supportEmail}`} className="text-brand-gold underline">
              {BRAND_CONFIG.supportEmail}
            </a>{' '}
            so your message goes straight to our inbox.
          </p>

          {mailtoNotice && (
            <div className="p-3.5 bg-brand-bg border border-brand-gold/40 rounded text-xs text-brand-ivory">
              Your email client should open with this draft. If it did not open, please email{' '}
              <a href={`mailto:${BRAND_CONFIG.supportEmail}`} className="text-brand-gold underline">
                {BRAND_CONFIG.supportEmail}
              </a>{' '}
              directly.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="contact-name" className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted block">
                  Your Name *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="contact-email" className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted block">
                  Your Email *
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="contact-topic" className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted block">
                Topic
              </label>
              <select
                id="contact-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3 py-2.5 text-xs text-brand-ivory focus:outline-none focus:border-brand-gold"
              >
                <option value="Sizing & Fit">Sizing &amp; Fit Question</option>
                <option value="Order Support">Order Support</option>
                <option value="Order Cancellation">Order Cancellation</option>
                <option value="Returns & Exchanges">Returns &amp; Exchanges</option>
                <option value="General">General Inquiry</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="contact-message" className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted block">
                Your Message *
              </label>
              <textarea
                id="contact-message"
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How can we help?"
                className="w-full bg-brand-bg border border-brand-gold/30 rounded px-3 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
              />
            </div>

            <button type="submit" className="w-full bennyz-btn-primary py-3.5">
              Open in Email App
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
