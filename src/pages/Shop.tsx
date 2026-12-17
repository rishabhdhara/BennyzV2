import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useCommerce } from '../context/CommerceContext';
import { ProductCard } from '../components/ProductCard';
import { CollectionKey } from '../types';
import { SlidersHorizontal, X, RotateCcw, Search } from 'lucide-react';
import { Seo } from '../components/Seo';

const COLLECTIONS_LIST: CollectionKey[] = ['PREMIUM', 'SOFT', 'VINTAGE', 'OLD SCHOOL'];

export const Shop: React.FC = () => {
  const { products, loading: productsLoading, error: productsError, configError } = useCommerce();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawCollection = searchParams.get('collection')?.toUpperCase() as CollectionKey | undefined;
  const collectionParam = rawCollection && COLLECTIONS_LIST.includes(rawCollection) ? rawCollection : null;
  const filterParam = searchParams.get('filter');
  const queryParam = searchParams.get('q') || '';

  const [selectedCollections, setSelectedCollections] = useState<CollectionKey[]>(
    collectionParam ? [collectionParam] : []
  );
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>(queryParam);
  const [sortBy, setSortBy] = useState<string>(filterParam === 'new' ? 'newest' : 'featured');
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState<boolean>(false);

  useEffect(() => {
    setSelectedCollections(collectionParam ? [collectionParam] : []);
    if (filterParam === 'new') {
      setSortBy('newest');
    }
  }, [collectionParam, filterParam]);

  const availableColors = useMemo(() => {
    const map = new Map<string, string>();
    products.forEach((p) => {
      p.colors.forEach((c) => map.set(c.name, c.hex));
    });
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [products]);

  const toggleCollection = (col: CollectionKey) => {
    setSelectedCollections((prev) =>
      prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]
    );
  };

  const toggleColor = (colorName: string) => {
    setSelectedColors((prev) =>
      prev.includes(colorName) ? prev.filter((c) => c !== colorName) : [...prev, colorName]
    );
  };

  const resetFilters = () => {
    setSelectedCollections([]);
    setSelectedColors([]);
    setSearchQuery('');
    setSortBy('featured');
    setSearchParams({});
  };

  const hasActiveFilters =
    selectedCollections.length > 0 ||
    selectedColors.length > 0 ||
    searchQuery.trim().length > 0 ||
    Boolean(filterParam);

  const filteredProducts = useMemo(() => {
    const cleanSearch = searchQuery.trim().toLowerCase();

    return products.filter((product) => {
      if (filterParam === 'new' && !product.isNewArrival) return false;
      if (filterParam === 'bestsellers' && !product.isBestseller) return false;

      if (selectedCollections.length > 0 && !selectedCollections.includes(product.collection)) {
        return false;
      }

      if (selectedColors.length > 0) {
        const hasColor = product.colors.some((c) => selectedColors.includes(c.name));
        if (!hasColor) return false;
      }

      if (cleanSearch) {
        const match =
          product.name.toLowerCase().includes(cleanSearch) ||
          product.tagline.toLowerCase().includes(cleanSearch) ||
          product.collection.toLowerCase().includes(cleanSearch) ||
          product.colors.some((c) => c.name.toLowerCase().includes(cleanSearch));
        if (!match) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'price-low') return a.price - b.price;
      if (sortBy === 'price-high') return b.price - a.price;
      if (sortBy === 'newest') return (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0);
      return 0;
    });
  }, [products, selectedCollections, selectedColors, searchQuery, sortBy, filterParam]);

  const pageHeading = collectionParam
    ? `${collectionParam} Collection`
    : filterParam === 'new'
    ? 'New Arrivals'
    : filterParam === 'bestsellers'
    ? 'Best Sellers'
    : 'All BENNYZ Tees';

  const FilterPanelContent = () => (
    <div className="space-y-6">
      <div className="space-y-2.5">
        <h4 className="text-[11px] font-mono uppercase tracking-[0.16em] text-brand-gold">
          Collection
        </h4>
        <div className="space-y-2">
          {COLLECTIONS_LIST.map((col) => (
            <label key={col} className="flex items-center gap-2.5 text-xs text-brand-ivory cursor-pointer hover:text-brand-gold">
              <input
                type="checkbox"
                checked={selectedCollections.includes(col)}
                onChange={() => toggleCollection(col)}
                className="accent-brand-gold"
              />
              <span>{col}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-2.5 pt-4 border-t border-brand-border">
        <h4 className="text-[11px] font-mono uppercase tracking-[0.16em] text-brand-gold">
          Colour
        </h4>
        <div className="space-y-2">
          {availableColors.map((c) => (
            <label
              key={c.name}
              className="flex items-center gap-2.5 text-xs text-brand-ivory cursor-pointer hover:text-brand-gold"
            >
              <input
                type="checkbox"
                checked={selectedColors.includes(c.name)}
                onChange={() => toggleColor(c.name)}
                className="accent-brand-gold"
              />
              <span
                className="w-3 h-3 rounded-full border border-brand-gold/40 inline-block shrink-0"
                style={{ backgroundColor: c.hex }}
              />
              <span>{c.name}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <Seo
        title={pageHeading}
        description="Shop BENNYZ vintage-inspired streetwear tees across Premium, Soft, Vintage, and Old School collections."
      />
      <div className="border-b border-brand-gold/25 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold block">
            BENNYZ Catalogue
          </span>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-brand-ivory">
            {pageHeading}
          </h1>
          <p className="text-xs sm:text-sm text-brand-muted max-w-xl">
            Vintage-inspired streetwear tees across Premium, Soft, Vintage, and Old School drops.
          </p>
        </div>

        <span className="text-xs font-mono text-brand-muted">
          {filteredProducts.length} {filteredProducts.length === 1 ? 'piece' : 'pieces'}
        </span>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1">
          <button
            type="button"
            onClick={() => setIsMobileFilterOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 border border-brand-gold/35 bg-brand-card text-brand-ivory text-xs uppercase tracking-[0.14em] font-medium shrink-0 hover:border-brand-gold rounded"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-brand-gold" />
            <span>Filter</span>
          </button>

          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-brand-gold absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tees by name, collection, colour..."
              aria-label="Search tees"
              className="w-full bg-brand-bg-2 border border-brand-gold/30 pl-9 pr-8 py-2.5 text-xs text-brand-ivory placeholder-brand-muted/60 focus:outline-none focus:border-brand-gold rounded"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-gold"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <label htmlFor="shop-sort" className="text-[11px] font-mono uppercase tracking-[0.14em] text-brand-muted">
            Sort:
          </label>
          <select
            id="shop-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-brand-bg-2 border border-brand-gold/30 text-xs px-3 py-2.5 text-brand-ivory focus:outline-none focus:border-brand-gold font-medium rounded"
          >
            <option value="featured">Featured</option>
            <option value="newest">Newest</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Active Filter Tags */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={resetFilters}
            className="text-[11px] text-brand-gold underline inline-flex items-center gap-1 hover:text-brand-ivory mr-2"
          >
            <RotateCcw className="w-3 h-3" /> Clear all
          </button>
          {selectedCollections.map((col) => (
            <span key={col} className="bg-brand-burgundy text-brand-ivory text-[11px] px-2.5 py-1 border border-brand-gold/35 rounded-full flex items-center gap-1.5">
              {col}
              <button type="button" onClick={() => toggleCollection(col)} aria-label={`Remove ${col} filter`}>
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          {selectedColors.map((col) => (
            <span key={col} className="bg-brand-card text-brand-ivory text-[11px] px-2.5 py-1 border border-brand-gold/30 rounded-full flex items-center gap-1.5">
              {col}
              <button type="button" onClick={() => toggleColor(col)} aria-label={`Remove ${col} filter`}>
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="hidden lg:block lg:col-span-3 sticky top-24 border border-brand-gold/30 bg-brand-card rounded-xl p-6">
          <div className="flex items-center justify-between border-b border-brand-border pb-3 mb-5">
            <span className="text-xs font-mono uppercase tracking-[0.16em] font-semibold text-brand-ivory">
              Filters
            </span>
            {hasActiveFilters && (
              <button type="button" onClick={resetFilters} className="text-[11px] text-brand-gold hover:underline">
                Reset
              </button>
            )}
          </div>
          <FilterPanelContent />
        </aside>

        <div className="lg:col-span-9">
          {configError || productsError ? (
            <div className="text-center py-16 bg-brand-card border border-brand-burgundy rounded-xl p-8 space-y-2">
              <h3 className="font-display text-2xl font-semibold text-brand-ivory">
                Storefront Configuration Needed
              </h3>
              <p className="text-xs text-brand-muted max-w-md mx-auto">
                {configError || productsError}
              </p>
            </div>
          ) : productsLoading ? (
            <div className="text-center py-20 text-xs font-mono uppercase tracking-[0.18em] text-brand-gold">
              Loading BENNYZ catalogue...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-20 bg-brand-card border border-brand-gold/25 rounded-xl p-8 space-y-4">
              <h3 className="font-display text-2xl font-semibold text-brand-ivory">
                No matching tees found
              </h3>
              <p className="text-xs text-brand-muted max-w-sm mx-auto">
                Try adjusting your search or clearing one of the active collection or colour filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="bennyz-btn-primary"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10">
              {filteredProducts.map((product, idx) => (
                <ProductCard key={product.id} product={product} priorityImage={idx < 2} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {isMobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filter products">
          <div className="fixed inset-0 bg-black/75" onClick={() => setIsMobileFilterOpen(false)} />
          <div className="fixed inset-y-0 right-0 max-w-xs w-full bg-brand-bg-2 shadow-2xl p-6 flex flex-col justify-between overflow-y-auto z-50 border-l border-brand-gold/30">
            <div>
              <div className="flex items-center justify-between pb-4 mb-5 border-b border-brand-border">
                <span className="font-display text-xl font-semibold text-brand-ivory">Filters</span>
                <button
                  type="button"
                  onClick={() => setIsMobileFilterOpen(false)}
                  className="p-1 text-brand-muted hover:text-brand-gold"
                  aria-label="Close filters"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <FilterPanelContent />
            </div>

            <div className="pt-6 border-t border-brand-border space-y-2">
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(false)}
                className="w-full bennyz-btn-primary"
              >
                Show {filteredProducts.length} Results
              </button>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="w-full py-2 text-xs text-brand-muted hover:text-brand-gold underline"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
