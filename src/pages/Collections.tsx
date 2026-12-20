import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { COLLECTION_CARDS } from '../data/products';
import { useCommerce } from '../context/CommerceContext';
import { ArchCard, FourPointStar, OrnateDivider } from '../components/BrandOrnaments';
import { Seo } from '../components/Seo';

export const Collections: React.FC = () => {
  const { products, provider } = useCommerce();
  const displayCollections = COLLECTION_CARDS.map((col) => {
    if (provider !== 'shopify') return col;
    const match = products.find((p) => p.collection === col.key);
    if (!match) return col;
    return {
      ...col,
      productSlug: match.slug,
      image: match.images.back?.src ? match.images.back : match.images.front,
      isPlaceholder: false,
    };
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      <Seo
        title="Our Collections"
        description="Explore the four BENNYZ collections: Premium, Soft, Vintage, and Old School."
      />

      <header className="text-center max-w-2xl mx-auto space-y-3">
        <OrnateDivider label="BENNYZ" />
        <h1 className="font-display text-4xl sm:text-6xl font-semibold text-brand-ivory">
          Our Collections
        </h1>
        <p className="text-xs sm:text-sm text-brand-muted">
          Four Stories. One Brand.
        </p>
      </header>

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
                loading={idx < 2 ? 'eager' : 'lazy'}
                decoding="async"
                className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-500"
              />
            </Link>

            <div className="px-5 pt-4 pb-6 text-center space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex justify-center">
                  <FourPointStar className="w-2.5 h-2.5 text-brand-gold" />
                </div>
                <h2 className="font-display text-2xl font-semibold text-brand-ivory">
                  {col.title}
                </h2>
                <p className="text-xs text-brand-muted">{col.subtitle}</p>
                {col.isPlaceholder && col.placeholderNote && (
                  <p className="text-[10px] font-mono text-brand-gold pt-1 leading-relaxed">
                    {col.placeholderNote}
                  </p>
                )}
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <Link
                  to={`/shop?collection=${encodeURIComponent(col.key)}`}
                  className="bennyz-btn-outline py-2.5 px-5 text-[11px]"
                >
                  <span>Shop {col.title}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
                <Link
                  to={`/product/${col.productSlug}`}
                  className="text-[11px] font-mono uppercase tracking-[0.14em] text-brand-gold hover:underline"
                >
                  View Featured Tee
                </Link>
              </div>
            </div>
          </ArchCard>
        ))}
      </div>
    </div>
  );
};
