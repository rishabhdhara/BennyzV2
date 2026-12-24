import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { BennyzLogo, BennyzMonogram } from '../components/BennyzLogo';
import { OrnateDivider } from '../components/BrandOrnaments';
import { useCommerce } from '../context/CommerceContext';
import { BRAND_CONFIG } from '../data/siteConfig';
import { Seo } from '../components/Seo';

export const About: React.FC = () => {
  const { products } = useCommerce();
  const featuredProduct =
    products.find((p) => p.collection === 'PREMIUM') || products[0];
  const showcaseImage =
    featuredProduct?.images.back?.src
      ? featuredProduct.images.back
      : featuredProduct?.images.front || {
          src: '/images/products/time-moves-forest-back.webp',
          width: 1024,
          height: 1536,
          alt: 'TIMELESS Bottle Green Oversized T-Shirt back artwork',
        };

  return (
    <div className="pb-20">
      <Seo
        title="About BENNYZ"
        description="BENNYZ is a vintage-inspired streetwear and menswear label established in 2025 in Mumbai, India."
      />

      {/* Editorial Intro */}
      <section className="border-b border-brand-gold/25 bg-brand-bg-2">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-brand-gold block">
              About BENNYZ · Est. {BRAND_CONFIG.establishedYear}
            </span>
            <h1 className="font-display text-4xl sm:text-6xl font-semibold text-brand-ivory leading-[1.05]">
              More than a clothing brand — it&apos;s a culture.
            </h1>
            <p className="text-sm text-brand-muted leading-relaxed max-w-lg">
              BENNYZ blends vintage soul, modern streetwear, and timeless style. Based in {BRAND_CONFIG.city}, we craft pieces for dreamers, thinkers, and everyone who wears the vibes differently.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <Link to="/shop" className="bennyz-btn-primary">
                <span>Explore Shop</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/collections" className="bennyz-btn-outline">
                <span>Our Collections</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[3/4] max-w-md mx-auto border border-brand-gold/35 rounded-xl overflow-hidden bg-brand-bg shadow-xl">
              <img
                src={showcaseImage.src}
                alt={showcaseImage.alt}
                width={showcaseImage.width}
                height={showcaseImage.height}
                loading="eager"
                decoding="async"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Brand Manifesto */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-4">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold block">
              Philosophy
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-brand-ivory mt-1">
              {BRAND_CONFIG.tagline}
            </h2>
          </div>

          <div className="md:col-span-8 space-y-4 text-sm text-brand-muted leading-relaxed">
            <p>
              Every BENNYZ tee begins with a story — antique horology and botanical illustration, coastal rose archways, golden-era Bombay cinema, and classic varsity spirit.
            </p>
            <p>
              Anchored in deep forest green, warm ivory, antique gold, and burgundy, our pieces are designed for daily wear across India.
            </p>
          </div>
        </div>

        {/* Four Stories */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-6 border-t border-brand-border">
          {[
            { num: '01', name: 'Premium', line: 'Timeless Elegance. In Every Detail.' },
            { num: '02', name: 'Soft', line: 'Dream Bigger. Wear Better.' },
            { num: '03', name: 'Vintage', line: 'Old Vibes. Forever Cool.' },
            { num: '04', name: 'Old School', line: 'Classic. Always.' },
          ].map((item) => (
            <div key={item.num} className="p-6 bg-brand-card border border-brand-gold/25 rounded-xl space-y-2">
              <span className="text-[10px] font-mono text-brand-gold uppercase tracking-[0.16em]">{item.num}</span>
              <h3 className="font-display text-xl font-semibold text-brand-ivory">{item.name}</h3>
              <p className="text-xs text-brand-muted leading-relaxed">{item.line}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Brand Wordmark & Crest */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        <div className="border border-brand-gold/35 bg-brand-bg-2 rounded-xl p-6 sm:p-10 space-y-6">
          <OrnateDivider label="House Marks" />
          <div className="text-center space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-brand-ivory">
              The Script Wordmark &amp; NN Crest
            </h2>
            <p className="text-xs text-brand-muted max-w-xl mx-auto">
              Paired across woven neck labels, chest embroidery, and printed editions from our Mumbai studio.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-8 bg-brand-bg border border-brand-gold/30 rounded-lg flex flex-col items-center justify-center gap-3">
              <BennyzLogo variant="ivory" size="md" />
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-gold">
                Ivory on Forest (#07180F)
              </span>
            </div>
            <div className="p-8 bg-brand-card border border-brand-gold/30 rounded-lg flex flex-col items-center justify-center gap-3">
              <BennyzLogo variant="gold" size="md" />
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-ivory">
                Gold on Card (#14271D)
              </span>
            </div>
            <div className="p-8 bg-brand-burgundy border border-brand-gold/30 rounded-lg flex flex-col items-center justify-center gap-3">
              <BennyzMonogram variant="gold" height={42} />
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-ivory">
                NN Crest on Burgundy (#77352F)
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
