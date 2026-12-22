import React from 'react';
import { Link } from 'react-router-dom';
import { Globe, ArrowUpRight } from 'lucide-react';
import { BennyzLogo } from './BennyzLogo';
import { FourPointStar } from './BrandOrnaments';
import { BRAND_CONFIG } from '../data/siteConfig';

export const Footer: React.FC = () => {
  const verifiedSocials = BRAND_CONFIG.socialLinks.filter((s) => Boolean(s.url));

  return (
    <footer className="no-print bg-brand-bg text-brand-ivory pt-16 pb-10 border-t border-brand-gold/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Wordmark & Tagline Band */}
        <div className="pb-12 border-b border-brand-gold/20 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3">
            <Link to="/" className="inline-block" aria-label="BENNYZ Home">
              <BennyzLogo variant="ivory" size="lg" />
            </Link>
            <p className="text-xs tracking-[0.22em] uppercase text-brand-gold font-medium">
              {BRAND_CONFIG.tagline}
            </p>
          </div>

          <p className="text-xs text-brand-muted max-w-sm leading-relaxed">
            Vintage-inspired streetwear and menswear from {BRAND_CONFIG.city}. Established {BRAND_CONFIG.establishedYear}.
          </p>
        </div>

        {/* Navigation Grid */}
        <div className="py-12 grid grid-cols-2 md:grid-cols-4 gap-8 sm:gap-10 border-b border-brand-gold/20">
          <div className="space-y-3">
            <h4 className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold">
              Collections
            </h4>
            <ul className="space-y-2.5 text-xs text-brand-ivory/80 font-light">
              <li>
                <Link to="/shop" className="hover:text-brand-gold transition-colors">
                  All Tees
                </Link>
              </li>
              <li>
                <Link to="/collections" className="hover:text-brand-gold transition-colors">
                  Our Collections
                </Link>
              </li>
              <li>
                <Link to="/shop?collection=PREMIUM" className="hover:text-brand-gold transition-colors">
                  Premium
                </Link>
              </li>
              <li>
                <Link to="/shop?collection=SOFT" className="hover:text-brand-gold transition-colors">
                  Soft
                </Link>
              </li>
              <li>
                <Link to="/shop?collection=VINTAGE" className="hover:text-brand-gold transition-colors">
                  Vintage
                </Link>
              </li>
              <li>
                <Link to="/shop?collection=OLD+SCHOOL" className="hover:text-brand-gold transition-colors">
                  Old School
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold">
              Brand
            </h4>
            <ul className="space-y-2.5 text-xs text-brand-ivory/80 font-light">
              <li>
                <Link to="/about" className="hover:text-brand-gold transition-colors">
                  About BENNYZ
                </Link>
              </li>
              <li>
                <Link to="/lookbook" className="hover:text-brand-gold transition-colors">
                  Lookbook
                </Link>
              </li>
              <li>
                <Link to="/game" className="hover:text-brand-gold transition-colors">
                  Game
                </Link>
              </li>
              <li>
                <Link to="/track-order" className="hover:text-brand-gold transition-colors">
                  Track Order
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-brand-gold transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-brand-gold transition-colors">
                  FAQs
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold">
              Policies
            </h4>
            <ul className="space-y-2.5 text-xs text-brand-ivory/80 font-light">
              <li>
                <Link to="/shipping-policy" className="hover:text-brand-gold transition-colors">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link to="/returns-and-refunds" className="hover:text-brand-gold transition-colors">
                  Returns &amp; Refunds
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-brand-gold transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms-and-conditions" className="hover:text-brand-gold transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold">
              Studio
            </h4>
            <div className="space-y-2.5 text-xs text-brand-ivory/80 font-light">
              <p className="text-brand-ivory">{BRAND_CONFIG.city}</p>
              <p className="text-brand-muted">{BRAND_CONFIG.supportEmail}</p>
              <p className="inline-flex items-center gap-1.5 text-[11px] text-brand-gold pt-1">
                <Globe className="w-3.5 h-3.5" />
                <span>{BRAND_CONFIG.shippingLabel}</span>
              </p>

              {verifiedSocials.length > 0 && (
                <div className="pt-2 flex flex-wrap gap-3">
                  {verifiedSocials.map((social) => (
                    <a
                      key={social.label}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-brand-ivory hover:text-brand-gold transition-colors"
                    >
                      <span>{social.label}</span>
                      <ArrowUpRight className="w-3 h-3 text-brand-gold" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Signature Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-brand-muted font-light">
          <div className="flex items-center gap-2 text-brand-ivory/75">
            <Globe className="w-3.5 h-3.5 text-brand-gold" />
            <span>{BRAND_CONFIG.shippingLabel}</span>
          </div>

          <div className="flex items-center gap-3 font-mono text-[10px] tracking-[0.22em] uppercase text-brand-gold">
            <span>BENNYZ</span>
            <FourPointStar className="w-2.5 h-2.5 text-brand-gold" />
            <span>EST. {BRAND_CONFIG.establishedYear}</span>
          </div>

          <span>© {new Date().getFullYear()} BENNYZ. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
};
