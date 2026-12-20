import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Product, ProductSize, ProductColor } from '../types';
import { formatPrice } from '../utils/formatters';
import { useCart } from '../context/CartContext';
import { Check, RotateCw } from 'lucide-react';
import { ArchCard } from './BrandOrnaments';

interface ProductCardProps {
  product: Product;
  priorityImage?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, priorityImage = false }) => {
  const { addToCart } = useCart();
  const [isCardHovered, setIsCardHovered] = useState(false);
  const [isImageHovered, setIsImageHovered] = useState(false);
  const [isMobileBackView, setIsMobileBackView] = useState(false);
  const [selectedColor, setSelectedColor] = useState<ProductColor>(product.defaultColor);
  const [quickAddSuccess, setQuickAddSuccess] = useState(false);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const suppressNextLinkClickRef = useRef(false);
  const lastTouchTimeRef = useRef(0);

  const hasBackImage = Boolean(
    product.images.back?.src && product.images.back.src !== product.images.front.src
  );

  const showBackImage = hasBackImage && (isImageHovered || isMobileBackView);

  const handleQuickAdd = (size: ProductSize, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const res = addToCart(product, size, selectedColor, 1);
    if (res.success) {
      setQuickAddSuccess(true);
      setTimeout(() => {
        setQuickAddSuccess(false);
      }, 1400);
    }
  };

  const handleImageMouseEnter = () => {
    if (Date.now() - lastTouchTimeRef.current < 600) return;
    if (hasBackImage) {
      setIsImageHovered(true);
    }
  };

  const handleImageMouseLeave = () => {
    setIsImageHovered(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    lastTouchTimeRef.current = Date.now();
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    lastTouchTimeRef.current = Date.now();
    if (!hasBackImage || !touchStartRef.current) return;

    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(deltaX) > 32 && Math.abs(deltaX) > Math.abs(deltaY)) {
      suppressNextLinkClickRef.current = true;
      setIsMobileBackView((prev) => !prev);
      setTimeout(() => {
        suppressNextLinkClickRef.current = false;
      }, 350);
    }
  };

  const handleImageLinkClick = (e: React.MouseEvent) => {
    if (suppressNextLinkClickRef.current) {
      e.preventDefault();
    }
  };

  const handleToggleMobileView = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsMobileBackView((prev) => !prev);
  };

  return (
    <article
      className="group flex flex-col"
      onMouseEnter={() => setIsCardHovered(true)}
      onMouseLeave={() => {
        setIsCardHovered(false);
        setIsImageHovered(false);
      }}
    >
      <ArchCard>
        {/* Fixed 3:4 Image Container */}
        <div
          className="relative aspect-[3/4] w-full overflow-hidden bg-brand-bg-2"
          onMouseEnter={handleImageMouseEnter}
          onMouseLeave={handleImageMouseLeave}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <Link
            to={`/product/${product.slug}`}
            onClick={handleImageLinkClick}
            className="block relative w-full h-full"
            aria-label={`View ${product.name}`}
          >
            <img
              src={product.images.front.src}
              alt={product.images.front.alt}
              width={product.images.front.width}
              height={product.images.front.height}
              loading={priorityImage ? 'eager' : 'lazy'}
              decoding="async"
              className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500 ease-in-out ${
                showBackImage ? 'opacity-0' : 'opacity-100'
              }`}
            />

            {hasBackImage && (
              <img
                src={product.images.back.src}
                alt={product.images.back.alt}
                width={product.images.back.width}
                height={product.images.back.height}
                loading="lazy"
                decoding="async"
                className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500 ease-in-out ${
                  showBackImage ? 'opacity-100' : 'opacity-0'
                }`}
              />
            )}
          </Link>

          {/* Collection Tag */}
          <span className="absolute top-3.5 left-3.5 z-10 pointer-events-none bg-brand-bg/90 text-brand-gold text-[9px] font-mono tracking-[0.18em] uppercase px-2.5 py-0.5 border border-brand-gold/40 rounded-full">
            {product.releaseTag}
          </span>

          {/* Mobile / Touch Back Toggle Pill & Desktop Hover Micro-Label */}
          {hasBackImage && (
            <>
              <button
                type="button"
                onClick={handleToggleMobileView}
                className="lg:hidden absolute top-3.5 right-3.5 z-20 inline-flex items-center gap-1 bg-brand-bg/90 text-brand-ivory border border-brand-gold/40 px-2.5 py-1 text-[9px] font-mono uppercase tracking-[0.12em] rounded-full hover:bg-brand-gold hover:text-brand-bg transition-colors"
                aria-label={isMobileBackView ? 'Show front view' : 'Show back view'}
                aria-pressed={isMobileBackView}
              >
                <RotateCw className="w-2.5 h-2.5" />
                <span>{isMobileBackView ? 'Front' : 'Back'}</span>
              </button>

              <span
                className={`hidden lg:inline-block absolute top-3.5 right-3.5 z-10 pointer-events-none px-2.5 py-0.5 text-[9px] font-mono uppercase tracking-[0.14em] border rounded-full transition-opacity duration-300 ${
                  showBackImage
                    ? 'opacity-100 bg-brand-gold text-brand-bg border-brand-gold'
                    : 'opacity-0 bg-brand-bg/90 text-brand-ivory border-brand-gold/30'
                }`}
              >
                Back
              </span>
            </>
          )}

          {/* Slim Quick Size Strip on Desktop Hover (S-XXL selectable) */}
          <div
            className={`hidden lg:block absolute inset-x-0 bottom-0 bg-brand-bg/95 border-t border-brand-gold/35 px-3 py-2.5 transition-all duration-300 z-20 ${
              isCardHovered ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none'
            }`}
          >
            {quickAddSuccess ? (
              <div className="flex items-center justify-center gap-1.5 py-1 text-[11px] font-medium text-brand-gold">
                <Check className="w-3.5 h-3.5 text-brand-gold" />
                <span>Added to Bag</span>
              </div>
            ) : (
              <div
                className={`grid gap-1.5 ${
                  product.availableSizes.length === 4 ? 'grid-cols-4' : 'grid-cols-5'
                }`}
              >
                {product.availableSizes.map((size) => {
                  const unavailable = product.unavailableSizes?.includes(size);
                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={unavailable}
                      onClick={(e) => handleQuickAdd(size, e)}
                      className={`py-1 text-[10px] font-mono border transition-colors rounded-sm ${
                        unavailable
                          ? 'border-brand-border/40 bg-brand-bg/60 text-brand-muted/40 cursor-not-allowed line-through'
                          : 'border-brand-gold/35 bg-brand-card text-brand-ivory hover:bg-brand-gold hover:text-brand-bg hover:border-brand-gold'
                      }`}
                      aria-label={`Quick add ${product.name} size ${size}`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </ArchCard>

      {/* Product Metadata */}
      <div className="mt-3.5 space-y-1.5 px-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-brand-muted">
            {product.defaultColor.name}
          </span>
          <div className="flex items-center gap-1.5">
            {product.colors.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => setSelectedColor(c)}
                className={`w-3 h-3 rounded-full transition-transform ${
                  selectedColor.code === c.code
                    ? 'ring-1 ring-offset-1 ring-offset-brand-bg ring-brand-gold scale-110'
                    : 'opacity-75 hover:opacity-100'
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

        <h3 className="font-display text-base sm:text-lg font-semibold text-brand-ivory group-hover:text-brand-gold transition-colors leading-snug">
          <Link to={`/product/${product.slug}`} className="block">
            {product.name}
          </Link>
        </h3>

        <div className="flex items-baseline justify-between">
          <span className="text-xs sm:text-sm font-semibold text-brand-gold">
            {formatPrice(product.price)}
          </span>
          <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand-muted">
            {product.collection}
          </span>
        </div>
      </div>
    </article>
  );
};
