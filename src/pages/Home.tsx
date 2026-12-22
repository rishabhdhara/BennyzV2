import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, AlertCircle, Gamepad2 } from 'lucide-react';
import { COLLECTION_CARDS, LOOKBOOK_LOOKS, resolveCollectionCards, resolveLookbookLooks } from '../data/products';
import { useCommerce } from '../context/CommerceContext';
import { ProductCard } from '../components/ProductCard';
import { BRAND_CONFIG } from '../data/siteConfig';
import { BennyzLogo } from '../components/BennyzLogo';
import { ArchCard, BotanicalClockFiligree, FourPointStar, OrnateDivider } from '../components/BrandOrnaments';
import { Seo } from '../components/Seo';

export const Home: React.FC = () => {
  const { products, provider, loading: productsLoading, error: productsError, configError } = useCommerce();
  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 4);
  const bestsellers = products.filter((p) => p.isBestseller).slice(0, 4);
  const displayCollections = resolveCollectionCards(COLLECTION_CARDS, products, provider);
  const displayLooks = resolveLookbookLooks(LOOKBOOK_LOOKS, products, provider);

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [newsletterFeedback, setNewsletterFeedback] = useState('');

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = newsletterEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setNewsletterStatus('error');
      setNewsletterFeedback('Please enter a valid email address.');
      return;
    }

    setNewsletterStatus('submitting');
    setNewsletterFeedback('');

    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNewsletterStatus('error');
        setNewsletterFeedback(data.error || 'Newsletter signups are unavailable right now.');
        return;
      }
      setNewsletterStatus('success');
      setNewsletterFeedback(
        data.alreadySubscribed
          ? 'You are already subscribed to BENNYZ updates.'
          : 'Subscribed. Thank you for joining BENNYZ.'
      );
      setNewsletterEmail('');
    } catch {
      setNewsletterStatus('error');
      setNewsletterFeedback('Unable to reach the newsletter service right now.');
    }
  };

  return (
    <div className="bg-brand-bg text-brand-ivory">
      <Seo
        title="BENNYZ — Wear The Vibes | Vintage-Inspired Streetwear & Menswear"
        description="BENNYZ — Wear The Vibes. Est. 2025 in Mumbai, India. Vintage-inspired streetwear and menswear tees across Premium, Soft, Vintage, and Old School collections."
      />

      {/* 1. EDITORIAL HERO */}
      <section className="relative overflow-hidden border-b border-brand-gold/25 bg-brand-bg">
        {/* Subtle cropped product artwork & pure SVG/CSS atmospheric framing (never fabricated photos) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute -left-24 top-1/2 -translate-y-1/2 w-[340px] h-[340px] text-brand-gold opacity-45">
            <BotanicalClockFiligree className="w-full h-full" />
          </div>
          <div className="hidden lg:block absolute right-0 top-0 bottom-0 w-[38%] opacity-20 mix-blend-luminosity">
            <img
              src="/images/products/time-moves-forest-detail-3.webp"
              alt=""
              width={542}
              height={474}
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-brand-bg via-brand-bg/70 to-brand-bg/40" />
          </div>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(20,39,29,0.55)_0%,rgba(7,24,15,0.96)_72%)]" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8">
            {/* Left Editorial Side Line */}
            <div className="hidden lg:flex lg:col-span-3 flex-col items-start gap-2.5 text-left">
              <p className="font-display italic text-lg text-brand-ivory/90 leading-snug">
                More than just
                <br />
                clothes.
              </p>
              <div className="flex items-center gap-2 text-brand-gold">
                <FourPointStar className="w-3 h-3" />
                <span className="h-px w-10 bg-brand-gold/55" />
              </div>
            </div>

            {/* Center Wordmark & Tagline */}
            <div className="lg:col-span-6 text-center space-y-5">
              <OrnateDivider label={BRAND_CONFIG.descriptor} />

              <h1 className="pt-2 pb-1">
                <span className="sr-only">BENNYZ — WEAR THE VIBES</span>
                <BennyzLogo variant="ivory" size="hero" />
                <FourPointStar className="w-4 h-4 text-brand-gold inline-block align-top ml-2 mt-2" />
              </h1>

              <p className="text-xs sm:text-sm font-mono uppercase tracking-[0.34em] text-brand-ivory/95">
                {BRAND_CONFIG.tagline}
              </p>

              <div className="pt-3 flex flex-wrap items-center justify-center gap-4">
                <Link to="/shop" className="bennyz-btn-outline">
                  <span>Explore Collection</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Right Editorial Side Line */}
            <div className="hidden lg:flex lg:col-span-3 flex-col items-end gap-2.5 text-right">
              <p className="font-display italic text-lg text-brand-ivory/90 leading-snug">
                A lifestyle
                <br />
                in every stitch.
              </p>
              <div className="flex items-center gap-2 text-brand-gold">
                <span className="h-px w-10 bg-brand-gold/55" />
                <FourPointStar className="w-3 h-3" />
              </div>
            </div>
          </div>

          {/* Mobile Side Lines */}
          <div className="mt-8 flex items-center justify-between text-xs font-display italic text-brand-muted lg:hidden border-t border-brand-gold/20 pt-4">
            <span>More than just clothes.</span>
            <span>A lifestyle in every stitch.</span>
          </div>
        </div>
      </section>

      {/* 2. THE FOUR ARCHED COLLECTION CARDS */}
      <section className="bg-brand-bg-2 border-b border-brand-gold/25 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.26em] text-brand-gold block">
              Four Stories · One Brand
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-brand-ivory">
              Our Collections
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayCollections.map((col, idx) => (
              <ArchCard key={col.key} className="flex flex-col">
                <div className="px-5 pt-6 pb-3 text-center">
                  <OrnateDivider label={col.key} />
                </div>

                <Link
                  to={`/shop?collection=${encodeURIComponent(col.key)}`}
                  className="mx-5 aspect-[3/4] overflow-hidden rounded-lg border border-brand-gold/25 bg-brand-bg block group"
                >
                  <img
                    src={col.image.src}
                    alt={col.image.alt}
                    width={col.image.width}
                    height={col.image.height}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                    className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-500"
                  />
                </Link>

                <div className="px-5 pt-4 pb-6 text-center space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-1">
                    <div className="flex justify-center">
                      <FourPointStar className="w-2.5 h-2.5 text-brand-gold" />
                    </div>
                    <h3 className="font-display text-xl font-semibold text-brand-ivory">
                      {col.title} Tee
                    </h3>
                    <p className="text-xs text-brand-muted">{col.subtitle}</p>
                    {col.isPlaceholder && (
                      <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-brand-gold pt-0.5">
                        Preview Placeholder
                      </p>
                    )}
                  </div>

                  <div className="pt-2">
                    <Link
                      to={`/shop?collection=${encodeURIComponent(col.key)}`}
                      className="bennyz-btn-outline py-2 px-5 text-[11px]"
                    >
                      <span>Shop Now</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </ArchCard>
            ))}
          </div>
        </div>
      </section>

      {/* 3. NEW ARRIVALS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-8">
        <div className="flex items-end justify-between border-b border-brand-gold/25 pb-4 gap-3">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-brand-gold block">
              01 / Current Drop
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-brand-ivory mt-1">
              New Arrivals
            </h2>
          </div>
          <Link
            to="/shop?filter=new"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] font-medium text-brand-gold hover:text-brand-ivory transition-colors shrink-0"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {configError || productsError ? (
          <div className="p-6 bg-brand-card border border-brand-burgundy rounded-xl text-xs text-brand-ivory">
            {configError || productsError}
          </div>
        ) : productsLoading ? (
          <div className="py-12 text-center text-xs font-mono uppercase tracking-[0.18em] text-brand-gold">
            Loading collection...
          </div>
        ) : newArrivals.length === 0 ? (
          <div className="py-10 text-center text-xs text-brand-muted">
            No products available yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-6">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 4. BEST SELLERS */}
      <section className="bg-brand-bg-2 border-y border-brand-gold/25 py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
              <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-brand-gold block">
                02 / Signature Pieces
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-brand-ivory">
                Best Sellers
              </h2>
              <p className="text-xs sm:text-sm text-brand-muted leading-relaxed max-w-sm">
                Iconic back artworks and vintage-inspired graphic tees built to anchor everyday streetwear rotation.
              </p>
              <div className="pt-2">
                <Link
                  to="/shop?filter=bestsellers"
                  className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.15em] font-semibold text-brand-gold border-b border-brand-gold pb-1 hover:text-brand-ivory hover:border-brand-ivory transition-colors"
                >
                  <span>Shop Best Sellers</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-6">
              {bestsellers.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. BRAND PHILOSOPHY */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 text-center space-y-5">
        <OrnateDivider label={`${BRAND_CONFIG.name} · ${BRAND_CONFIG.tagline}`} />
        <h2 className="font-display text-3xl sm:text-4xl font-semibold text-brand-ivory leading-snug pt-2">
          A blend of vintage soul, modern streetwear, and timeless style.
        </h2>
        <p className="text-xs sm:text-sm text-brand-muted max-w-xl mx-auto leading-relaxed">
          Established in {BRAND_CONFIG.establishedYear} in {BRAND_CONFIG.city}. We create pieces for dreamers, thinkers, and the ones who wear the vibes differently.
        </p>
        <div className="pt-2">
          <Link to="/about" className="bennyz-btn-outline">
            <span>Our Story</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* 6. LOOKBOOK STRIP */}
      <section className="bg-brand-bg-2 border-y border-brand-gold/25 py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex items-end justify-between gap-3">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-brand-gold block">
                03 / Editorial Lookbook
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-brand-ivory mt-1">
                Wear The Vibes
              </h2>
            </div>
            <Link
              to="/lookbook"
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] font-medium text-brand-gold hover:text-brand-ivory transition-colors shrink-0"
            >
              <span>Full Lookbook</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {displayLooks.map((look) => (
              <Link
                key={look.id}
                to="/lookbook"
                className="group border border-brand-gold/30 bg-brand-card rounded-xl overflow-hidden hover:border-brand-gold transition-colors"
              >
                <div className="aspect-[3/4] overflow-hidden bg-brand-bg">
                  <img
                    src={look.image.src}
                    alt={look.image.alt}
                    width={look.image.width}
                    height={look.image.height}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-500"
                  />
                </div>
                <div className="p-3.5 sm:p-4 space-y-1 border-t border-brand-border">
                  <span className="text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.14em] text-brand-gold block">
                    {look.edition}
                  </span>
                  <h3 className="font-display text-base font-medium text-brand-ivory group-hover:text-brand-gold transition-colors">
                    {look.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. BENNYZ GAME SECTION */}
      <section className="bg-brand-bg border-b border-brand-gold/25 py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ArchCard className="relative overflow-hidden p-7 sm:p-10 lg:p-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -bottom-16 w-[280px] h-[280px] text-brand-gold opacity-20"
            >
              <BotanicalClockFiligree className="w-full h-full" />
            </div>

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-brand-gold">
                    04 / BENNYZ Game
                  </span>
                  <span className="text-[10px] font-mono uppercase tracking-[0.14em] px-2.5 py-0.5 rounded-full border border-brand-gold/35 bg-brand-bg text-brand-gold">
                    Coming Soon
                  </span>
                </div>

                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-brand-ivory">
                  Play to Unlock BENNYZ Drops.
                </h2>

                <p className="text-xs sm:text-sm text-brand-muted max-w-xl leading-relaxed">
                  Our interactive BENNYZ game experience is in development and will live right here on the storefront — compete for verified rewards and special drop access.
                </p>
              </div>

              <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
                <Link to="/game" className="bennyz-btn-outline">
                  <Gamepad2 className="w-4 h-4" />
                  <span>Enter Game Hub</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </ArchCard>
        </div>
      </section>

      {/* 8. NEWSLETTER */}
      <section className="bg-brand-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
            <div className="lg:col-span-6 space-y-1.5">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold block">
                Newsletter
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-brand-ivory">
                First access to new BENNYZ drops.
              </h2>
            </div>

            <div className="lg:col-span-6">
              {newsletterStatus === 'success' ? (
                <div className="p-4 bg-brand-card border border-brand-gold/40 rounded-lg flex items-center gap-3 text-xs text-brand-ivory">
                  <CheckCircle2 className="w-4 h-4 text-brand-gold shrink-0" />
                  <span>{newsletterFeedback}</span>
                </div>
              ) : (
                <form onSubmit={handleNewsletterSubmit} className="space-y-2">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="email"
                      value={newsletterEmail}
                      onChange={(e) => {
                        setNewsletterEmail(e.target.value);
                        if (newsletterStatus === 'error') setNewsletterStatus('idle');
                      }}
                      placeholder="Enter your email address"
                      aria-label="Email address for newsletter"
                      className="flex-1 bg-brand-bg-2 border border-brand-gold/35 rounded px-4 py-3 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold"
                    />
                    <button
                      type="submit"
                      disabled={newsletterStatus === 'submitting'}
                      className="bennyz-btn-primary rounded py-3 px-7 shrink-0 disabled:opacity-50"
                    >
                      {newsletterStatus === 'submitting' ? 'Subscribing...' : 'Subscribe'}
                    </button>
                  </div>
                  {newsletterStatus === 'error' && (
                    <p className="text-[11px] text-rose-300 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{newsletterFeedback}</span>
                    </p>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
