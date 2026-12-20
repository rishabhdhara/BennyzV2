import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { LOOKBOOK_LOOKS, resolveLookbookLooks } from '../data/products';
import { useCommerce } from '../context/CommerceContext';
import { ArrowRight, MapPin, Tag } from 'lucide-react';
import { formatPrice } from '../utils/formatters';
import { Seo } from '../components/Seo';

export const Lookbook: React.FC = () => {
  const { products, provider } = useCommerce();
  const displayLooks = resolveLookbookLooks(LOOKBOOK_LOOKS, products, provider);
  const [activeLookId, setActiveLookId] = useState<string>(LOOKBOOK_LOOKS[0].id);

  const activeLook = displayLooks.find((l) => l.id === activeLookId) || displayLooks[0];
  const taggedProducts = products.filter(
    (p) =>
      activeLook.taggedProductIds.includes(p.id) ||
      activeLook.edition.startsWith(p.collection)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-16">
      <Seo title="Lookbook" description="Explore the BENNYZ editorial lookbook across all four collections." />
      <div className="max-w-2xl space-y-3">
        <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold block">
          BENNYZ Lookbook
        </span>
        <h1 className="font-display text-4xl sm:text-6xl font-semibold text-brand-ivory">
          Wear The Vibes
        </h1>
        <p className="text-xs sm:text-sm text-brand-muted leading-relaxed">
          Four stories across one house — Premium, Soft, Vintage, and Old School tees photographed in full detail.
        </p>
      </div>

      {/* Featured Look Spread */}
      <div className="bg-brand-bg-2 text-brand-ivory grid grid-cols-1 lg:grid-cols-12 border border-brand-gold/35 rounded-xl overflow-hidden">
        <div className="lg:col-span-6 relative min-h-[380px] sm:min-h-[540px] flex items-center justify-center overflow-hidden bg-brand-bg p-4 sm:p-6">
          <img
            src={activeLook.image.src}
            alt={activeLook.image.alt}
            width={activeLook.image.width}
            height={activeLook.image.height}
            loading="eager"
            decoding="async"
            className="w-full max-h-[560px] object-contain"
          />
          <div className="absolute top-5 left-5 bg-brand-bg/90 px-3 py-1.5 border border-brand-gold/40 rounded-full text-[10px] font-mono tracking-[0.14em] text-brand-gold uppercase flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" />
            <span>{activeLook.setting}</span>
          </div>
        </div>

        <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between gap-8 bg-brand-card">
          <div className="space-y-4">
            <span className="text-[10px] font-mono tracking-[0.2em] text-brand-gold uppercase block">
              {activeLook.edition}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-brand-ivory leading-snug">
              {activeLook.title}
            </h2>
            <p className="text-xs text-brand-ivory/85 leading-relaxed">
              {activeLook.caption}
            </p>
            <p className="text-xs text-brand-muted leading-relaxed pt-2 border-t border-brand-gold/25">
              <strong className="text-brand-ivory font-medium">Details:</strong> {activeLook.stylingNotes}
            </p>
          </div>

          <div className="border-t border-brand-gold/25 pt-5 space-y-3">
            <span className="text-[10px] font-mono tracking-[0.16em] uppercase text-brand-gold flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" />
              <span>Featured Piece</span>
            </span>

            <div className="space-y-2.5">
              {taggedProducts.map((p) => (
                <Link
                  key={p.id}
                  to={`/product/${p.slug}`}
                  className="p-3 bg-brand-bg border border-brand-gold/25 rounded-lg flex items-center justify-between hover:border-brand-gold transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={p.images.front.src}
                      alt={p.images.front.alt}
                      width={p.images.front.width}
                      height={p.images.front.height}
                      loading="lazy"
                      decoding="async"
                      className="w-10 h-12 object-cover border border-brand-gold/30 rounded-sm"
                    />
                    <div>
                      <h4 className="text-xs text-brand-ivory font-medium group-hover:text-brand-gold transition-colors">
                        {p.name}
                      </h4>
                      <p className="text-[11px] text-brand-muted">
                        {p.defaultColor.name} · <span className="text-brand-gold">{formatPrice(p.price)}</span>
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-brand-gold group-hover:translate-x-1 transition-transform" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* All Looks Grid */}
      <div className="space-y-6">
        <div className="flex items-end justify-between border-b border-brand-gold/25 pb-4">
          <h2 className="font-display text-2xl font-semibold text-brand-ivory">
            All Stories
          </h2>
          <span className="text-xs font-mono text-brand-muted">
            {displayLooks.length} Looks
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {displayLooks.map((look) => (
            <button
              key={look.id}
              type="button"
              onClick={() => {
                setActiveLookId(look.id);
                window.scrollTo({ top: 140, behavior: 'smooth' });
              }}
              className={`text-left group bg-brand-card border rounded-xl overflow-hidden transition-all ${
                activeLookId === look.id
                  ? 'border-brand-gold ring-1 ring-brand-gold'
                  : 'border-brand-gold/25 hover:border-brand-gold'
              }`}
            >
              <div className="aspect-[3/4] overflow-hidden bg-brand-bg relative">
                <img
                  src={look.image.src}
                  alt={look.image.alt}
                  width={look.image.width}
                  height={look.image.height}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-700"
                />
                {activeLookId === look.id && (
                  <span className="absolute top-3 right-3 bg-brand-gold text-brand-bg text-[9px] font-mono font-semibold uppercase tracking-[0.14em] px-2.5 py-0.5 rounded-full">
                    Selected
                  </span>
                )}
              </div>
              <div className="p-4 space-y-1.5 border-t border-brand-border">
                <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-gold block">
                  {look.edition}
                </span>
                <h3 className="font-display text-lg font-medium text-brand-ivory">
                  {look.title}
                </h3>
                <p className="text-xs text-brand-muted line-clamp-2">
                  {look.stylingNotes}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
