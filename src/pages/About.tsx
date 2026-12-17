import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { BennyzLogo, BennyzMonogram } from '../components/BennyzLogo';
import { BRAND_CONFIG } from '../data/siteConfig';

export const About: React.FC = () => {
  return (
    <div className="pb-20">
      {/* Editorial Intro */}
      <section className="border-b border-brand-gold/25 bg-brand-forest">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold block">
              About BENNYZ
            </span>
            <h1 className="font-display text-4xl sm:text-6xl font-semibold text-brand-ivory leading-[1.05]">
              {BRAND_CONFIG.tagline}
            </h1>
            <p className="text-sm text-brand-tobacco leading-relaxed max-w-lg">
              BENNYZ is an independent men&apos;s T-shirt label fusing Rich Vintage Luxury with modern Streetwear proportions across Forest Green, Oxblood, Burnt Copper, and Midnight Blue.
            </p>
            <div className="pt-2">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-brand-gold text-brand-obsidian text-xs uppercase tracking-[0.16em] font-semibold hover:bg-brand-tobacco transition-colors"
              >
                <span>Shop T-Shirts</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[4/3] border border-brand-gold/30 overflow-hidden bg-brand-obsidian">
              <img
                src="/images/products/time-moves-forest-back.webp"
                alt="Time Moves Forest Green Tee back artwork"
                width={656}
                height={715}
                loading="eager"
                decoding="async"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Design Focus */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-4">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold block">
              Focus
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-brand-ivory mt-1">
              One garment, done properly.
            </h2>
          </div>

          <div className="md:col-span-8 space-y-4 text-sm text-brand-tobacco leading-relaxed">
            <p>
              Instead of launching dozens of unrelated categories, BENNYZ concentrates on men&apos;s T-shirts — oversized cuts, boxy proportions, regular everyday blocks, clean minimal tees, and vintage garage graphics.
            </p>
            <p>
              Every piece is dyed and finished in our six-colour signature system — Forest Green, Oxblood, Burnt Copper, Antique Gold, Midnight Blue, and Tobacco Tan.
            </p>
          </div>
        </div>

        {/* Three Fit Blocks */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-brand-border">
          <div className="p-6 bg-brand-surface border border-brand-gold/25 space-y-2">
            <span className="text-[10px] font-mono text-brand-gold uppercase tracking-[0.16em]">01</span>
            <h3 className="font-display text-xl font-semibold text-brand-ivory">Oversized</h3>
            <p className="text-xs text-brand-tobacco leading-relaxed">
              Dropped shoulder line and generous torso room for an easy, relaxed silhouette.
            </p>
          </div>
          <div className="p-6 bg-brand-surface border border-brand-gold/25 space-y-2">
            <span className="text-[10px] font-mono text-brand-gold uppercase tracking-[0.16em]">02</span>
            <h3 className="font-display text-xl font-semibold text-brand-ivory">Boxy</h3>
            <p className="text-xs text-brand-tobacco leading-relaxed">
              Squared chest width paired with a clean, slightly shorter hem that avoids fabric bunching.
            </p>
          </div>
          <div className="p-6 bg-brand-surface border border-brand-gold/25 space-y-2">
            <span className="text-[10px] font-mono text-brand-gold uppercase tracking-[0.16em]">03</span>
            <h3 className="font-display text-xl font-semibold text-brand-ivory">Regular Fit</h3>
            <p className="text-xs text-brand-tobacco leading-relaxed">
              Classic shoulder placement and balanced drape suited to solo wear or layering.
            </p>
          </div>
        </div>
      </section>

      {/* Brand Wordmark & Identity System */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        <div className="border border-brand-gold/30 bg-brand-obsidian p-6 sm:p-10 space-y-6">
          <div className="space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold block">
              Visual Identity &amp; Palette
            </span>
            <h2 className="font-display text-2xl font-semibold text-brand-ivory">
              The OG BENNYZ Crest &amp; Wordmark
            </h2>
            <p className="text-xs text-brand-tobacco max-w-xl">
              Signature serif wordmark integrated with the BENNYZ collar-crest monogram, paired with our Forest Green (#173B35), Oxblood (#702B3A), Burnt Copper (#A85F3D), Antique Gold (#C19A55), Midnight Blue (#263B5A), and Tobacco Tan (#C69B78) palette.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-8 bg-brand-forest border border-brand-gold/30 flex flex-col items-center justify-center gap-3">
              <BennyzLogo variant="light" height={34} />
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-gold">
                Ivory on Forest Green
              </span>
            </div>
            <div className="p-8 bg-brand-midnight border border-brand-gold/30 flex flex-col items-center justify-center gap-3">
              <BennyzLogo variant="gold" height={34} />
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-ivory">
                Gold on Midnight Blue
              </span>
            </div>
            <div className="p-8 bg-brand-oxblood border border-brand-gold/30 flex flex-col items-center justify-center gap-3">
              <BennyzMonogram variant="gold" height={46} />
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-ivory">
                NN Crest on Oxblood
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
