import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useCommerce } from '../context/CommerceContext';
import { isPlaceholderValue } from '../data/siteConfig';
import { ProductColor, ProductSize } from '../types';
import { formatPrice } from '../utils/formatters';
import { useCart } from '../context/CartContext';
import { SizeChartModal } from '../components/SizeChartModal';
import { DeliveryChecker } from '../components/DeliveryChecker';
import { ProductCard } from '../components/ProductCard';
import { BennyzMonogram } from '../components/BennyzLogo';
import { parseProductDescription } from '../utils/productCopy';
import { NotFound } from './NotFound';
import { Ruler, ChevronRight, ChevronLeft, ChevronDown, ZoomIn, X } from 'lucide-react';
import { Seo } from '../components/Seo';

export const ProductDetails: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const { products, loading: commerceLoading, error: commerceError, configError } = useCommerce();

  const product = products.find((p) => p.slug === slug || p.id === slug);

  const imagesList = useMemo(() => {
    if (!product) return [];
    const items = [
      { key: 'front', label: product.images.front.label || 'Front View', ...product.images.front },
    ];
    if (product.images.back && product.images.back.src !== product.images.front.src) {
      items.push({
        key: 'back',
        label: product.images.back.label || 'Back View',
        ...product.images.back,
      });
    }
    product.images.details.forEach((detail, idx) => {
      items.push({
        key: `detail-${idx + 1}`,
        label: detail.label || `Detail ${idx + 1}`,
        ...detail,
      });
    });
    return items;
  }, [product]);

  const parsedDescription = useMemo(
    () => (product ? parseProductDescription(product.description, product.descriptionHtml) : null),
    [product]
  );

  const [selectedColor, setSelectedColor] = useState<ProductColor | null>(
    product ? product.defaultColor : null
  );
  const [selectedSize, setSelectedSize] = useState<ProductSize | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isZoomOpen, setIsZoomOpen] = useState<boolean>(false);
  const [isSizeChartOpen, setIsSizeChartOpen] = useState<boolean>(false);
  const [sizeError, setSizeError] = useState<string | null>(null);
  const [activeAccordion, setActiveAccordion] = useState<string>('artwork');

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!product) return;
    setSelectedColor(product.defaultColor);
    setSelectedSize(null);
    setQuantity(1);
    setActiveIndex(0);
    setIsZoomOpen(false);
    setSizeError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [slug, product]);

  useEffect(() => {
    if (!isZoomOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsZoomOpen(false);
      if (e.key === 'ArrowLeft') setActiveIndex((prev) => (prev - 1 + imagesList.length) % imagesList.length);
      if (e.key === 'ArrowRight') setActiveIndex((prev) => (prev + 1) % imagesList.length);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isZoomOpen, imagesList.length]);

  if (configError || commerceError) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-3">
        <h1 className="font-display text-3xl font-semibold text-brand-ivory">Unable to Load Product</h1>
        <p className="text-xs text-brand-muted">{configError || commerceError}</p>
      </div>
    );
  }

  if (commerceLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center text-xs font-mono uppercase tracking-[0.18em] text-brand-gold">
        Loading piece...
      </div>
    );
  }

  if (!product) {
    return <NotFound />;
  }

  const activeColor = selectedColor || product.defaultColor;
  const activeImage = imagesList[activeIndex] || imagesList[0];
  const activePrice =
    (selectedSize &&
      (product.shopifyVariantPrices?.[`${activeColor.code}-${selectedSize}`] ??
        product.shopifyVariantPrices?.[selectedSize])) ??
    product.price;

  const handlePrevImage = () => {
    setActiveIndex((prev) => (prev - 1 + imagesList.length) % imagesList.length);
  };

  const handleNextImage = () => {
    setActiveIndex((prev) => (prev + 1) % imagesList.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || imagesList.length <= 1) return;
    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(deltaX) > 36 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < 0) handleNextImage();
      else handlePrevImage();
    }
  };

  const sizeRangeLabel =
    product.availableSizes.length > 1
      ? `${product.availableSizes[0]}–${product.availableSizes[product.availableSizes.length - 1]}`
      : product.availableSizes[0] || 'available';

  const handleAddToCart = () => {
    if (!selectedSize) {
      setSizeError(`Please select a size (${sizeRangeLabel}) before adding to your bag.`);
      return;
    }
    setSizeError(null);
    addToCart(product, selectedSize, activeColor, quantity);
  };

  const handleBuyNow = () => {
    if (!selectedSize) {
      setSizeError(`Please select a size (${sizeRangeLabel}) to continue.`);
      return;
    }
    setSizeError(null);
    const res = addToCart(product, selectedSize, activeColor, quantity);
    if (res.success) {
      navigate('/checkout');
    }
  };

  const relatedProducts = products.filter((p) => p.id !== product.id);

  // Only display garment specification rows that have confirmed (non-placeholder) values
  const confirmedSpecs = [
    { label: 'Fabric Weight', value: product.specifications.fabricWeight },
    { label: 'Composition', value: product.specifications.composition },
    { label: 'Knit / Weave', value: product.specifications.weave },
    { label: 'Fit Profile', value: product.specifications.fitSummary },
  ].filter((row) => !isPlaceholderValue(row.value));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-16">
      <Seo title={product.name} description={product.tagline} />
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-2 text-xs text-brand-muted" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-brand-gold transition-colors">Home</Link>
        <ChevronRight className="w-3 h-3" />
        <Link to="/shop" className="hover:text-brand-gold transition-colors">Shop</Link>
        <ChevronRight className="w-3 h-3" />
        <Link
          to={`/shop?collection=${encodeURIComponent(product.collection)}`}
          className="hover:text-brand-gold transition-colors"
        >
          {product.collection}
        </Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-brand-ivory font-medium">{product.name}</span>
      </nav>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Product Gallery (Front, Back, Details) + Click-to-Zoom */}
        <div className="lg:col-span-7 space-y-4">
          <div
            className="relative aspect-[3/4] bg-brand-card overflow-hidden border border-brand-gold/35 rounded-xl select-none group"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <button
              type="button"
              onClick={() => setIsZoomOpen(true)}
              className="w-full h-full block cursor-zoom-in text-left"
              aria-label={`Zoom ${activeImage.alt}`}
            >
              <img
                src={activeImage.src}
                alt={activeImage.alt}
                width={activeImage.width}
                height={activeImage.height}
                loading="eager"
                decoding="async"
                className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
              />
            </button>

            <div className="absolute top-4 left-4 flex flex-wrap gap-2 z-10 pointer-events-none">
              <span className="bg-brand-bg/90 text-brand-gold border border-brand-gold/40 text-[10px] font-mono tracking-[0.16em] uppercase px-2.5 py-1 rounded-full">
                {product.collection}
              </span>
              {product.isCollectionPlaceholder && (
                <span className="bg-brand-burgundy/90 text-brand-ivory border border-brand-gold/30 text-[10px] font-mono tracking-[0.12em] uppercase px-2.5 py-1 rounded-full">
                  Old School Preview
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsZoomOpen(true)}
              className="absolute top-4 right-4 z-10 inline-flex items-center gap-1.5 bg-brand-bg/90 border border-brand-gold/35 text-brand-ivory hover:text-brand-gold px-2.5 py-1.5 rounded-full text-[10px] font-mono uppercase tracking-[0.12em] transition-colors"
              aria-label="Zoom image"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Zoom</span>
            </button>

            {imagesList.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevImage}
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-brand-bg/90 border border-brand-gold/40 flex items-center justify-center text-brand-ivory hover:bg-brand-gold hover:text-brand-bg transition-colors"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextImage}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-brand-bg/90 border border-brand-gold/40 flex items-center justify-center text-brand-ivory hover:bg-brand-gold hover:text-brand-bg transition-colors"
                  aria-label="Next image"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}

            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between z-10 pointer-events-none">
              <span className="bg-brand-bg/90 border border-brand-gold/30 text-brand-ivory text-[10px] font-mono uppercase tracking-[0.14em] px-3 py-1 rounded-full">
                {activeImage.label}
              </span>
              {imagesList.length > 1 && (
                <div className="flex items-center gap-1.5 bg-brand-bg/90 border border-brand-gold/30 px-2.5 py-1.5 rounded-full pointer-events-auto">
                  {imagesList.map((img, idx) => (
                    <button
                      key={img.key}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`w-2 h-2 rounded-full transition-colors ${
                        idx === activeIndex ? 'bg-brand-gold' : 'bg-brand-muted/40 hover:bg-brand-muted'
                      }`}
                      aria-label={`View ${img.label}`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Thumbnails Row (only real supplied shots) */}
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {imagesList.map((img, idx) => (
              <button
                key={img.key}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`text-left border rounded-lg overflow-hidden transition-all bg-brand-card ${
                  activeIndex === idx
                    ? 'border-brand-gold ring-1 ring-brand-gold'
                    : 'border-brand-border opacity-75 hover:opacity-100'
                }`}
              >
                <div className="aspect-[3/4] overflow-hidden bg-brand-bg-2">
                  <img
                    src={img.src}
                    alt={img.alt}
                    width={img.width}
                    height={img.height}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <span className="block px-2 py-1.5 text-[10px] font-mono uppercase tracking-[0.1em] text-brand-ivory truncate">
                  {img.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Purchase & Garment Details */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2 border-b border-brand-border pb-5">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.18em] text-brand-gold">
              <span>{product.collection} Collection</span>
              <span>{product.sku}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-brand-ivory">
              {product.name}
            </h1>
            <p className="text-xs sm:text-sm text-brand-muted leading-relaxed">
              {product.tagline}
            </p>
            <div className="flex items-baseline gap-3 pt-2">
              <span className="text-2xl font-semibold text-brand-gold">
                {formatPrice(activePrice)}
              </span>
              <span className="text-[11px] text-brand-muted">
                Inclusive of taxes
              </span>
            </div>
          </div>

          {/* Colour Selection */}
          <div className="space-y-2.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-mono uppercase tracking-[0.14em] text-brand-muted">
                Colour
              </span>
              <span className="font-medium text-brand-ivory">{activeColor.name}</span>
            </div>
            <div className="flex items-center gap-3">
              {product.colors.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => setSelectedColor(c)}
                  className={`w-7 h-7 rounded-full transition-all ${
                    activeColor.code === c.code
                      ? 'ring-2 ring-offset-2 ring-offset-brand-bg ring-brand-gold scale-105'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{
                    backgroundColor: c.hex,
                    border: '1px solid rgba(182,154,104,0.45)',
                  }}
                  title={c.name}
                  aria-label={`Select colour ${c.name}`}
                />
              ))}
            </div>
          </div>

          {/* Size Selection (S–XXL, no hardcoded inventory counts) */}
          <div className="space-y-2.5">
            <div className="flex justify-between items-center text-xs">
              <div className="flex items-center gap-1.5">
                <span className="font-mono uppercase tracking-[0.14em] text-brand-muted">
                  Size
                </span>
                {selectedSize && (
                  <span className="font-semibold text-brand-gold">({selectedSize})</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsSizeChartOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs text-brand-gold hover:underline font-medium"
              >
                <Ruler className="w-3.5 h-3.5" />
                <span>Size Guide</span>
              </button>
            </div>

            <div
              className={`grid gap-2 ${
                product.availableSizes.length === 4 ? 'grid-cols-4' : 'grid-cols-5'
              }`}
            >
              {product.availableSizes.map((size) => {
                const isSelected = selectedSize === size;
                const unavailable = product.unavailableSizes?.includes(size);
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={unavailable}
                    onClick={() => {
                      setSelectedSize(size);
                      setSizeError(null);
                    }}
                    className={`py-3 text-xs font-mono font-medium border rounded transition-colors ${
                      unavailable
                        ? 'bg-brand-bg/50 border-brand-border/40 text-brand-muted/40 cursor-not-allowed line-through'
                        : isSelected
                        ? 'bg-brand-ivory text-brand-bg border-brand-ivory font-semibold'
                        : 'bg-brand-card border-brand-gold/35 text-brand-ivory hover:border-brand-gold'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>

            {sizeError ? (
              <p className="text-xs text-rose-300 font-medium">{sizeError}</p>
            ) : selectedSize ? (
              <p className="text-[11px] text-brand-muted">
                Size {selectedSize} selected.
              </p>
            ) : (
              <p className="text-[11px] text-brand-muted">
                Select a size ({sizeRangeLabel}) to add this tee to your bag.
              </p>
            )}
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-3">
              <div className="flex items-center border border-brand-gold/35 bg-brand-card rounded">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-10 h-12 flex items-center justify-center text-sm text-brand-ivory hover:bg-brand-bg-2"
                  aria-label="Decrease quantity"
                >
                  -
                </button>
                <span className="w-10 text-center text-xs font-mono font-medium text-brand-ivory">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                  className="w-10 h-12 flex items-center justify-center text-sm text-brand-ivory hover:bg-brand-bg-2"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                className="flex-1 bennyz-btn-primary py-3.5"
              >
                Add to Bag
              </button>
            </div>

            <button
              type="button"
              onClick={handleBuyNow}
              className="w-full py-3.5 px-6 rounded-full bg-brand-burgundy border border-brand-gold/40 text-brand-ivory hover:bg-brand-gold hover:text-brand-bg transition-colors text-xs tracking-[0.16em] uppercase font-semibold"
            >
              Buy Now
            </button>
          </div>

          {/* Formatted Description, Product Details & Features */}
          {parsedDescription && (
            <div className="pt-2 space-y-5 border-t border-brand-border">
              {parsedDescription.introParagraphs.length > 0 && (
                <div className="space-y-2.5 text-xs sm:text-sm text-brand-muted leading-relaxed">
                  {parsedDescription.introParagraphs.map((para, idx) => (
                    <p
                      key={idx}
                      className={
                        idx === 0 && para.length <= 75
                          ? 'font-display text-base sm:text-lg italic text-brand-ivory'
                          : undefined
                      }
                    >
                      {para}
                    </p>
                  ))}
                </div>
              )}

              {parsedDescription.details.length > 0 && (
                <div className="p-4 bg-brand-card/70 border border-brand-gold/25 rounded-lg space-y-3">
                  <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-brand-gold block">
                    Product Details
                  </span>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                    {parsedDescription.details.map((row) => (
                      <div
                        key={row.label}
                        className={/^design$/i.test(row.label) ? 'col-span-2' : undefined}
                      >
                        <dt className="text-[10px] font-mono uppercase tracking-[0.12em] text-brand-muted">
                          {row.label}
                        </dt>
                        <dd className="text-brand-ivory font-medium mt-0.5">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {parsedDescription.features.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-brand-gold block">
                    Features
                  </span>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-brand-muted">
                    {parsedDescription.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-brand-gold mt-1 text-[10px]">◆</span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {parsedDescription.closingLine && (
                <p className="font-display text-sm sm:text-base italic text-brand-gold">
                  {parsedDescription.closingLine}
                </p>
              )}
            </div>
          )}

          {/* Editorial Product Story (before BENNYZ Garment Mark) */}
          {product.story && (
            <div className="p-5 bg-brand-card/85 border border-brand-gold/35 rounded-xl space-y-3.5">
              <div className="space-y-1 border-b border-brand-gold/20 pb-3">
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold block">
                  {product.story.title}
                </span>
                {product.story.quote && (
                  <p className="font-display text-lg sm:text-xl italic text-brand-ivory">
                    {product.story.quote}
                  </p>
                )}
              </div>

              <div className="space-y-2.5 text-xs sm:text-sm text-brand-muted leading-relaxed">
                {product.story.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>

              {(product.story.tagline || product.story.footer) && (
                <div className="pt-2 border-t border-brand-gold/20 space-y-1">
                  {product.story.tagline && (
                    <p className="font-display text-sm italic text-brand-ivory">
                      {product.story.tagline}
                    </p>
                  )}
                  {product.story.footer && (
                    <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-brand-gold">
                      {product.story.footer}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Woven Crest Detail */}
          <div className="p-4 bg-brand-card border border-brand-gold/30 rounded-lg flex items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-brand-gold block">
                BENNYZ Garment Mark
              </span>
              <p className="text-xs text-brand-ivory">
                {product.collection} · {selectedSize || sizeRangeLabel}
              </p>
            </div>
            <div className="px-3 py-2 bg-brand-bg border border-brand-gold/40 rounded">
              <BennyzMonogram variant="gold" height={24} />
            </div>
          </div>

          <DeliveryChecker />

          {/* Accordions */}
          <div className="border-t border-brand-border divide-y divide-brand-border text-xs">
            <div className="py-3.5">
              <button
                type="button"
                onClick={() => setActiveAccordion(activeAccordion === 'artwork' ? '' : 'artwork')}
                className="w-full flex justify-between items-center text-left font-mono uppercase tracking-[0.14em] text-brand-ivory hover:text-brand-gold"
              >
                <span>Artwork &amp; Design Notes</span>
                <ChevronDown
                  className={`w-4 h-4 text-brand-gold transition-transform ${activeAccordion === 'artwork' ? 'rotate-180' : ''}`}
                />
              </button>
              {activeAccordion === 'artwork' && (
                <div className="mt-3 space-y-2 text-brand-muted leading-relaxed">
                  <p>{product.artworkNotes}</p>
                  {!isPlaceholderValue(product.fitNotes) && <p>{product.fitNotes}</p>}
                </div>
              )}
            </div>

            <div className="py-3.5">
              <button
                type="button"
                onClick={() => setActiveAccordion(activeAccordion === 'care' ? '' : 'care')}
                className="w-full flex justify-between items-center text-left font-mono uppercase tracking-[0.14em] text-brand-ivory hover:text-brand-gold"
              >
                <span>Care &amp; Specifications</span>
                <ChevronDown
                  className={`w-4 h-4 text-brand-gold transition-transform ${activeAccordion === 'care' ? 'rotate-180' : ''}`}
                />
              </button>
              {activeAccordion === 'care' && (
                <div className="mt-3 space-y-3 text-brand-muted leading-relaxed">
                  {confirmedSpecs.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
                      {confirmedSpecs.map((spec) => (
                        <div key={spec.label}>
                          <span className="font-semibold text-brand-ivory block">{spec.label}</span>
                          <span>{spec.value}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div>
                    <span className="font-semibold text-brand-ivory block text-[11px] mb-1">Care</span>
                    <ul className="list-disc list-inside space-y-1 text-[11px]">
                      {product.specifications.careInstructions.map((inst, i) => (
                        <li key={i}>{inst}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>

            <div className="py-3.5">
              <button
                type="button"
                onClick={() => setActiveAccordion(activeAccordion === 'shipping' ? '' : 'shipping')}
                className="w-full flex justify-between items-center text-left font-mono uppercase tracking-[0.14em] text-brand-ivory hover:text-brand-gold"
              >
                <span>Shipping &amp; Return Information</span>
                <ChevronDown
                  className={`w-4 h-4 text-brand-gold transition-transform ${activeAccordion === 'shipping' ? 'rotate-180' : ''}`}
                />
              </button>
              {activeAccordion === 'shipping' && (
                <div className="mt-3 space-y-2 text-brand-muted leading-relaxed text-[11px]">
                  <p>
                    • Shipping across India. Complimentary standard shipping on orders of ₹1,999 or more (₹99 below ₹1,999).
                  </p>
                  <p>
                    • Review our{' '}
                    <Link to="/shipping-policy" className="underline text-brand-gold">Shipping Policy</Link>{' '}
                    and{' '}
                    <Link to="/returns-and-refunds" className="underline text-brand-gold">Returns &amp; Refunds</Link>{' '}
                    pages for details.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      <section className="border-t border-brand-border pt-14 space-y-8">
        <div className="flex justify-between items-end">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold block">
              More From BENNYZ
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-brand-ivory mt-1">
              Explore the Collection
            </h2>
          </div>
          <Link to="/shop" className="text-xs uppercase tracking-[0.14em] font-medium text-brand-gold hover:underline">
            View All
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-8 sm:gap-6">
          {relatedProducts.map((rel) => (
            <ProductCard key={rel.id} product={rel} />
          ))}
        </div>
      </section>

      {/* Click-to-Zoom Lightbox Modal */}
      {isZoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Zoomed view of ${activeImage.alt}`}
          onClick={() => setIsZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setIsZoomOpen(false)}
            className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-brand-card border border-brand-gold/40 text-brand-ivory hover:text-brand-gold flex items-center justify-center"
            aria-label="Close zoomed image"
          >
            <X className="w-5 h-5" />
          </button>

          {imagesList.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrevImage();
                }}
                className="absolute left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-brand-card border border-brand-gold/40 text-brand-ivory hover:bg-brand-gold hover:text-brand-bg flex items-center justify-center"
                aria-label="Previous zoomed image"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNextImage();
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-brand-card border border-brand-gold/40 text-brand-ivory hover:bg-brand-gold hover:text-brand-bg flex items-center justify-center"
                aria-label="Next zoomed image"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div
            className="max-w-3xl max-h-[88vh] flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={activeImage.src}
              alt={activeImage.alt}
              width={activeImage.width}
              height={activeImage.height}
              className="max-h-[80vh] w-auto object-contain rounded-lg border border-brand-gold/30"
            />
            <span className="text-xs font-mono uppercase tracking-[0.16em] text-brand-gold">
              {product.name} — {activeImage.label}
            </span>
          </div>
        </div>
      )}

      <SizeChartModal
        isOpen={isSizeChartOpen}
        onClose={() => setIsSizeChartOpen(false)}
        productName={product.name}
      />
    </div>
  );
};
